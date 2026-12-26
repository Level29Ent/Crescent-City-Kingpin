package com.level29ent.crescentcitykingpin;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(CrescentBillingPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
