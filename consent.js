// The address and publishable key are meant to be public. They give no access without the owner's sign-in.
const client = supabase.createClient("https://wxecrinlrftcrzmtrqkv.supabase.co", "sb_publishable_ho4LV5PV-XINBYkKfehiAg_vMPaAOgN", {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});
const authorizationId = new URLSearchParams(location.search).get("authorization_id");
const byId = (id) => document.getElementById(id);
const say = (text) => { byId("message").textContent = text; };

function leave(result) {
  const url = result.data?.redirect_url;
  if (result.error || !url) return say("That did not work. Go back to your chat app and start the connection again.");
  say("Done. Taking you back…");
  location.assign(url);
}

async function askForApproval() {
  const details = await client.auth.oauth.getAuthorizationDetails(authorizationId);
  if (details.error) return say("This request has expired. Go back to your chat app and start the connection again.");
  if (!details.data.authorization_id) return leave(details); // Already approved earlier.
  byId("client").textContent = details.data.client.name;
  byId("destination").textContent = new URL(details.data.redirect_uri).host;
  say("");
  byId("approve").hidden = false;
}

async function decide(method) {
  byId("yes").disabled = byId("no").disabled = true;
  byId("approve").hidden = true;
  // Keep supabase-js from navigating by itself, so leave() handles every result.
  leave(await client.auth.oauth[method](authorizationId, { skipBrowserRedirect: true }));
}

byId("signin").addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = event.target.querySelector("button");
  button.disabled = true;
  say("Signing in…");
  const { error } = await client.auth.signInWithPassword({ email: byId("email").value, password: byId("password").value });
  byId("password").value = "";
  button.disabled = false;
  if (error) return say("Sign-in failed. Check your email and password.");
  byId("signin").hidden = true;
  await askForApproval();
});
byId("yes").addEventListener("click", () => decide("approveAuthorization"));
byId("no").addEventListener("click", () => decide("denyAuthorization"));

if (window.top !== window.self) {
  document.body.textContent = ""; // Never run inside another site's page.
} else if (!authorizationId) {
  say("Nothing to approve. Start the connection from ChatGPT or Claude.");
} else {
  say("Sign in to connect a chat app.");
  byId("signin").hidden = false;
}
