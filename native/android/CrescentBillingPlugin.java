package com.level29ent.crescentcitykingpin;

import com.android.billingclient.api.*;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Consumer;

@CapacitorPlugin(name = "CrescentBilling")
public class CrescentBillingPlugin extends Plugin implements PurchasesUpdatedListener {
    private static final Set<String> ALLOWED = new HashSet<>(Arrays.asList(
        "com.level29ent.crescentcitykingpin.theme_royal",
        "com.level29ent.crescentcitykingpin.theme_midnight",
        "com.level29ent.crescentcitykingpin.supporter"));
    private BillingClient client;
    private boolean connecting = false;
    private final List<Object[]> waiting = new ArrayList<>();
    private final Map<String, ProductDetails> details = new ConcurrentHashMap<>();
    private final Map<String, Purchase> purchases = new ConcurrentHashMap<>();
    private PluginCall pending;
    private String pendingId;

    @Override public void load() {
        client = BillingClient.newBuilder(getContext()).setListener(this)
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .build();
    }

    @SuppressWarnings("unchecked")
    private void ready(PluginCall call, Consumer<BillingClient> action) {
        getActivity().runOnUiThread(() -> {
            if (client.isReady()) { action.accept(client); return; }
            waiting.add(new Object[]{call, action});
            if (connecting) return;
            connecting = true;
            client.startConnection(new BillingClientStateListener() {
                @Override public void onBillingSetupFinished(BillingResult result) {
                    getActivity().runOnUiThread(() -> {
                        connecting = false;
                        List<Object[]> queue = new ArrayList<>(waiting); waiting.clear();
                        for (Object[] item : queue) {
                            PluginCall c = (PluginCall) item[0];
                            if (result.getResponseCode() == BillingClient.BillingResponseCode.OK)
                                ((Consumer<BillingClient>) item[1]).accept(client);
                            else c.reject("Google Play Billing is unavailable.");
                        }
                    });
                }
                @Override public void onBillingServiceDisconnected() {
                    getActivity().runOnUiThread(() -> {
                        connecting = false;
                        for (Object[] item : waiting) ((PluginCall) item[0]).reject("Google Play Billing disconnected.");
                        waiting.clear();
                    });
                }
            });
        });
    }

    private void query(BillingClient c, Consumer<BillingResult> done) {
        List<QueryProductDetailsParams.Product> list = new ArrayList<>();
        for (String id : ALLOWED) list.add(QueryProductDetailsParams.Product.newBuilder()
            .setProductId(id).setProductType(BillingClient.ProductType.INAPP).build());
        c.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(list).build(),
            (result, found) -> {
                if (result.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                    details.clear();
                    for (ProductDetails d : found.getProductDetailsList()) details.put(d.getProductId(), d);
                }
                done.accept(result);
            });
    }

    @PluginMethod public void getProducts(PluginCall call) {
        ready(call, c -> query(c, result -> {
            if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                call.reject("Unable to load Google Play products."); return;
            }
            JSArray out = new JSArray();
            for (ProductDetails d : details.values()) {
                ProductDetails.OneTimePurchaseOfferDetails offer = d.getOneTimePurchaseOfferDetails();
                if (offer != null) out.put(new JSObject().put("id", d.getProductId()).put("displayPrice", offer.getFormattedPrice()));
            }
            call.resolve(new JSObject().put("products", out));
        }));
    }

    private List<JSObject> encode(Purchase p) {
        List<JSObject> out = new ArrayList<>();
        if (!getContext().getPackageName().equals(p.getPackageName())) return out;
        String status;
        if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) status = "purchased";
        else if (p.getPurchaseState() == Purchase.PurchaseState.PENDING) status = "pending";
        else return out;
        purchases.put(p.getPurchaseToken(), p);
        for (String id : p.getProducts()) if (ALLOWED.contains(id))
            out.add(new JSObject().put("productId", id).put("transactionId", p.getPurchaseToken())
                .put("status", status).put("verified", "purchased".equals(status)));
        return out;
    }

    @PluginMethod public void purchase(PluginCall call) {
        String id = call.getString("id", "");
        if (!ALLOWED.contains(id)) { call.reject("Unknown product."); return; }
        ready(call, c -> query(c, result -> getActivity().runOnUiThread(() -> {
            ProductDetails d = details.get(id);
            if (result.getResponseCode() != BillingClient.BillingResponseCode.OK || d == null) {
                call.reject("Product unavailable."); return;
            }
            if (pending != null) { call.reject("Another purchase is in progress."); return; }
            pending = call; pendingId = id;
            BillingFlowParams params = BillingFlowParams.newBuilder()
                .setProductDetailsParamsList(Collections.singletonList(
                    BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(d).build())).build();
            BillingResult launched = c.launchBillingFlow(getActivity(), params);
            if (launched.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                pending = null; pendingId = null; call.reject("Unable to open Google Play checkout.");
            }
        })));
    }

    @Override public void onPurchasesUpdated(BillingResult result, List<Purchase> list) {
        getActivity().runOnUiThread(() -> {
            PluginCall call = pending; String id = pendingId;
            pending = null; pendingId = null;
            JSArray updates = new JSArray();
            JSObject matched = null;
            if (result.getResponseCode() == BillingClient.BillingResponseCode.OK && list != null) {
                for (Purchase p : list) for (JSObject t : encode(p)) {
                    updates.put(t);
                    if (id != null && id.equals(t.getString("productId"))) matched = t;
                }
            }
            if (call != null) {
                if (matched != null) call.resolve(matched);
                else if (result.getResponseCode() == BillingClient.BillingResponseCode.USER_CANCELED)
                    call.resolve(new JSObject().put("productId", id).put("transactionId", "")
                        .put("status", "cancelled").put("verified", false));
                else call.reject("Google Play did not complete the purchase. Use Restore Purchases to check ownership.");
            } else if (updates.length() > 0) {
                notifyListeners("purchasesUpdated", new JSObject().put("transactions", updates));
            }
        });
    }

    @PluginMethod public void restore(PluginCall call) {
        ready(call, c -> c.queryPurchasesAsync(
            QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build(),
            (result, list) -> {
                if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                    call.reject("Unable to restore Google Play purchases."); return;
                }
                JSArray out = new JSArray();
                for (Purchase p : list) for (JSObject t : encode(p)) out.put(t);
                call.resolve(new JSObject().put("transactions", out));
            }));
    }

    @PluginMethod public void finish(PluginCall call) {
        String token = call.getString("transactionId", "");
        Purchase p = purchases.get(token);
        if (p == null || p.getPurchaseState() != Purchase.PurchaseState.PURCHASED
            || !p.getProducts().contains(call.getString("productId", ""))) {
            call.reject("Unknown purchase."); return;
        }
        if (p.isAcknowledged()) { call.resolve(); return; }
        ready(call, c -> c.acknowledgePurchase(
            AcknowledgePurchaseParams.newBuilder().setPurchaseToken(token).build(), result -> {
                if (result.getResponseCode() == BillingClient.BillingResponseCode.OK) call.resolve();
                else call.reject("Unable to acknowledge purchase.");
            }));
    }

    @Override protected void handleOnDestroy() {
        if (pending != null) { pending.reject("Purchase interrupted."); pending = null; }
        if (client != null) client.endConnection();
        super.handleOnDestroy();
    }
}
