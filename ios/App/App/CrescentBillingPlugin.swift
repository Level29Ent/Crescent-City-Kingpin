import Foundation
import Capacitor
import StoreKit
import UIKit

@objc(CrescentBillingPlugin)
public class CrescentBillingPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "CrescentBillingPlugin"
    public let jsName = "CrescentBilling"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "getProducts", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "purchase", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "restore", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "finish", returnType: CAPPluginReturnPromise)
    ]
    private let allowed = [
        "com.level29ent.crescentcitykingpin.theme_royal",
        "com.level29ent.crescentcitykingpin.theme_midnight",
        "com.level29ent.crescentcitykingpin.supporter"
    ]
    private var updates: Task<Void, Never>?

    override public func load() {
        updates = Task { [weak self] in
            for await result in Transaction.updates {
                guard let self = self else { return }
                if case .verified(let transaction) = result, self.allowed.contains(transaction.productID) {
                    self.notifyListeners("purchasesUpdated", data: ["transactions": [self.encode(transaction)]])
                }
            }
        }
    }
    deinit { updates?.cancel() }

    private func encode(_ t: Transaction) -> [String: Any] {
        return ["productId": t.productID, "transactionId": String(t.id),
                "status": t.revocationDate == nil ? "purchased" : "revoked", "verified": true]
    }

    @objc func getProducts(_ call: CAPPluginCall) {
        Task {
            do {
                let products = try await Product.products(for: allowed)
                let out: [[String: Any]] = products.filter { $0.type == .nonConsumable }.map {
                    ["id": $0.id, "displayPrice": $0.displayPrice]
                }
                call.resolve(["products": out])
            } catch { call.reject("Unable to load App Store products.") }
        }
    }

    @objc func purchase(_ call: CAPPluginCall) {
        guard let id = call.getString("id"), allowed.contains(id) else {
            call.reject("Unknown product."); return
        }
        Task {
            do {
                guard let product = try await Product.products(for: [id]).first,
                      product.type == .nonConsumable else {
                    call.reject("Product unavailable."); return
                }
                switch try await product.purchase() {
                case .success(let verification):
                    switch verification {
                    case .verified(let transaction): call.resolve(encode(transaction))
                    case .unverified: call.reject("The App Store transaction could not be verified.")
                    }
                case .pending:
                    call.resolve(["productId": id, "transactionId": "", "status": "pending", "verified": false])
                case .userCancelled:
                    call.resolve(["productId": id, "transactionId": "", "status": "cancelled", "verified": false])
                @unknown default:
                    call.reject("Unknown App Store purchase result.")
                }
            } catch { call.reject("The App Store purchase failed.") }
        }
    }

    @objc func restore(_ call: CAPPluginCall) {
        Task {
            do {
                if call.getBool("interactive") == true { try await AppStore.sync() }
                var out: [[String: Any]] = []
                for await result in Transaction.currentEntitlements {
                    switch result {
                    case .verified(let transaction):
                        if allowed.contains(transaction.productID) { out.append(encode(transaction)) }
                    case .unverified:
                        call.reject("An App Store entitlement could not be verified."); return
                    }
                }
                call.resolve(["transactions": out])
            } catch { call.reject("Unable to restore App Store purchases.") }
        }
    }

    @objc func finish(_ call: CAPPluginCall) {
        guard let id = call.getString("transactionId"),
              let product = call.getString("productId"), allowed.contains(product) else {
            call.reject("Unknown transaction."); return
        }
        Task {
            for await result in Transaction.unfinished {
                if case .verified(let transaction) = result,
                   String(transaction.id) == id, transaction.productID == product {
                    await transaction.finish()
                    call.resolve(); return
                }
            }
            call.resolve()
        }
    }
}

// Set the root view controller in Main.storyboard to this custom class.
class CrescentBridgeViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(CrescentBillingPlugin())
    }
}
