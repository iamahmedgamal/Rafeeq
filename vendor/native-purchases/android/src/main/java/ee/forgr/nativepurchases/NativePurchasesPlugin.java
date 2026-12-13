package ee.forgr.nativepurchases;

import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.function.Consumer;
import org.json.JSONArray;

/** Android bridge for Rafeeq Play subscriptions. The server alone grants Pro and acknowledges a purchase. */
@CapacitorPlugin(name = "NativePurchases")
public class NativePurchasesPlugin extends Plugin {
  private final AtomicBoolean checkoutOpen = new AtomicBoolean();

  private final class Request {
    final PluginCall call;
    final BillingClient billing;
    final AtomicBoolean done = new AtomicBoolean();
    final boolean checkout;

    Request(PluginCall call, boolean checkout, PurchasesUpdatedListener listener) {
      this.call = call;
      this.checkout = checkout;
      billing = BillingClient.newBuilder(getContext().getApplicationContext())
        .setListener(listener)
        .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
        .build();
    }

    void run(Consumer<BillingClient> onReady) {
      try {
        billing.startConnection(new BillingClientStateListener() {
          @Override public void onBillingSetupFinished(BillingResult result) {
            if (done.get()) return;
            if (ok(result)) {
              try { onReady.accept(billing); } catch (RuntimeException error) { reject("Google Play is unavailable"); }
            } else reject("Google Play is unavailable");
          }
          @Override public void onBillingServiceDisconnected() { reject("Google Play disconnected"); }
        });
      } catch (RuntimeException error) { reject("Google Play is unavailable"); }
    }

    void finish(JSObject value, String error) {
      if (!done.compareAndSet(false, true)) return;
      try {
        billing.endConnection();
      } finally {
        if (checkout) checkoutOpen.set(false);
        if (error == null) call.resolve(value); else call.reject(error);
      }
    }
    void resolve(JSObject value) { finish(value, null); }
    void reject(String error) { finish(null, error); }
  }

  @PluginMethod public void isBillingSupported(PluginCall call) {
    Request request = new Request(call, false, (result, purchases) -> {});
    request.run(billing -> request.resolve(new JSObject().put("isBillingSupported",
      ok(billing.isFeatureSupported(BillingClient.FeatureType.SUBSCRIPTIONS)))));
  }

  @PluginMethod public void getPluginVersion(PluginCall call) {
    call.resolve(new JSObject().put("version", "0.0.25").put("serverOwnedPlay", true));
  }

  private static boolean ok(BillingResult result) {
    return result.getResponseCode() == BillingClient.BillingResponseCode.OK;
  }

  private static QueryProductDetailsParams productsQuery(List<String> ids) {
    List<QueryProductDetailsParams.Product> products = new ArrayList<>();
    for (String id : ids) {
      products.add(QueryProductDetailsParams.Product.newBuilder().setProductId(id)
        .setProductType(BillingClient.ProductType.SUBS).build());
    }
    return QueryProductDetailsParams.newBuilder().setProductList(products).build();
  }

  private static List<ProductDetails.SubscriptionOfferDetails> baseOffers(ProductDetails product) {
    List<ProductDetails.SubscriptionOfferDetails> offers = new ArrayList<>();
    List<ProductDetails.SubscriptionOfferDetails> returned = product.getSubscriptionOfferDetails();
    if (returned == null) return offers;
    for (ProductDetails.SubscriptionOfferDetails offer : returned) {
      List<ProductDetails.PricingPhase> phases = offer.getPricingPhases().getPricingPhaseList();
      if (offer.getOfferId() == null && phases.size() == 1 &&
          phases.get(0).getRecurrenceMode() == ProductDetails.RecurrenceMode.INFINITE_RECURRING) offers.add(offer);
    }
    return offers;
  }

  @PluginMethod public void getProducts(PluginCall call) {
    JSONArray ids = call.getArray("productIdentifiers");
    if (ids == null || ids.length() == 0) { call.reject("Missing Play subscription IDs"); return; }
    List<String> products = new ArrayList<>();
    for (int i = 0; i < ids.length(); i++) products.add(ids.optString(i));
    queryOffers(call, products);
  }

  @PluginMethod public void getProduct(PluginCall call) {
    String id = call.getString("productIdentifier", "");
    if (id.isEmpty()) { call.reject("Missing Play subscription ID"); return; }
    queryOffers(call, Collections.singletonList(id));
  }

  private void queryOffers(PluginCall call, List<String> ids) {
    if (!"subs".equals(call.getString("productType"))) { call.reject("Only Play subscriptions are supported"); return; }
    Request request = new Request(call, false, (result, purchases) -> {});
    request.run(billing -> billing.queryProductDetailsAsync(productsQuery(ids), (result, details) -> {
      if (!ok(result)) { request.reject("Play plans unavailable"); return; }
      JSONArray rows = new JSONArray();
      for (ProductDetails product : details.getProductDetailsList()) {
        for (ProductDetails.SubscriptionOfferDetails offer : baseOffers(product)) {
          ProductDetails.PricingPhase phase = offer.getPricingPhases().getPricingPhaseList().get(0);
          rows.put(new JSObject().put("identifier", product.getProductId()).put("planIdentifier", offer.getBasePlanId())
            .put("offerToken", offer.getOfferToken()).put("billingPeriod", phase.getBillingPeriod())
            .put("priceString", phase.getFormattedPrice()).put("title", product.getName()));
        }
      }
      request.resolve(new JSObject().put("products", rows));
    }));
  }

  @PluginMethod public void purchaseProduct(PluginCall call) {
    String id = call.getString("productIdentifier", "");
    String plan = call.getString("planIdentifier", "");
    String token = call.getString("offerToken", "");
    String price = call.getString("priceString", "");
    String uid = call.getString("accountId", "");
    if (!"subs".equals(call.getString("productType")) || id.isEmpty() || plan.isEmpty() || token.isEmpty() ||
        price.isEmpty() || uid.isEmpty() || uid.length() > 64) { call.reject("Missing Play offer or Rafeeq account"); return; }
    if (!checkoutOpen.compareAndSet(false, true)) { call.reject("A Play purchase is already open"); return; }
    final Request[] holder = new Request[1];
    try {
      holder[0] = new Request(call, true, (result, purchases) -> {
        Request request = holder[0];
        if (ok(result) && purchases != null) {
          for (Purchase purchase : purchases) {
            if (!purchase.getProducts().contains(id)) continue;
            int state = purchase.getPurchaseState();
            if (state == Purchase.PurchaseState.PENDING || state == Purchase.PurchaseState.PURCHASED) {
              request.resolve(purchaseRow(purchase));
              return;
            }
          }
        }
        request.reject("Play purchase did not complete");
      });
    } catch (RuntimeException error) { checkoutOpen.set(false); call.reject("Google Play is unavailable"); return; }
    Request request = holder[0];
    request.run(billing -> billing.queryPurchasesAsync(ownedQuery(), (ownership, owned) -> {
      if (!ok(ownership)) { request.reject("Cannot check existing Play subscriptions"); return; }
      for (Purchase purchase : owned) {
        if (purchase.getPurchaseState() == Purchase.PurchaseState.PURCHASED || purchase.getPurchaseState() == Purchase.PurchaseState.PENDING) {
          request.reject("Restore or manage the existing Play subscription before buying another one");
          return;
        }
      }
      billing.queryProductDetailsAsync(productsQuery(Collections.singletonList(id)), (result, details) -> {
        if (!ok(result)) { request.reject("Play plan unavailable"); return; }
        for (ProductDetails product : details.getProductDetailsList()) {
          if (!id.equals(product.getProductId())) continue;
          for (ProductDetails.SubscriptionOfferDetails offer : baseOffers(product)) {
            String latestPrice = offer.getPricingPhases().getPricingPhaseList().get(0).getFormattedPrice();
            if (!plan.equals(offer.getBasePlanId()) || !token.equals(offer.getOfferToken()) || !price.equals(latestPrice)) continue;
            BillingFlowParams.ProductDetailsParams params = BillingFlowParams.ProductDetailsParams.newBuilder()
              .setProductDetails(product).setOfferToken(token).build();
            BillingFlowParams flow = BillingFlowParams.newBuilder().setObfuscatedAccountId(uid)
              .setProductDetailsParamsList(Collections.singletonList(params)).build();
            if (getActivity() == null) { request.reject("Rafeeq is not open"); return; }
            getActivity().runOnUiThread(() -> {
              if (request.done.get()) return;
              try {
                if (!ok(billing.launchBillingFlow(getActivity(), flow))) request.reject("Play checkout did not open");
              } catch (RuntimeException error) { request.reject("Play checkout did not open"); }
            });
            return;
          }
        }
        request.reject("Play offer changed; reload plans before buying");
      });
    }));
  }

  private static QueryPurchasesParams ownedQuery() {
    return QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.SUBS).build();
  }

  private static JSObject purchaseRow(Purchase purchase) {
    return new JSObject().put("transactionId", purchase.getPurchaseToken()).put("productIds", new JSONArray(purchase.getProducts()))
      .put("pending", purchase.getPurchaseState() == Purchase.PurchaseState.PENDING)
      .put("accountId", purchase.getAccountIdentifiers() == null ? "" : purchase.getAccountIdentifiers().getObfuscatedAccountId());
  }

  @PluginMethod public void restorePurchases(PluginCall call) {
    Request request = new Request(call, false, (result, purchases) -> {});
    request.run(billing -> billing.queryPurchasesAsync(ownedQuery(), (result, purchases) -> {
      if (!ok(result)) { request.reject("Cannot check existing Play subscriptions"); return; }
      JSONArray rows = new JSONArray();
      for (Purchase purchase : purchases) {
        int state = purchase.getPurchaseState();
        if (state == Purchase.PurchaseState.PURCHASED || state == Purchase.PurchaseState.PENDING) rows.put(purchaseRow(purchase));
      }
      request.resolve(new JSObject().put("purchases", rows));
    }));
  }
}
