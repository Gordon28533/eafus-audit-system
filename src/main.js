// Starts the app once the page has loaded: if someone is already signed in, go straight in; otherwise show the login screen.

window.addEventListener('DOMContentLoaded', async () => {
  const asOf = document.getElementById('asOfDate');
  if (asOf) asOf.textContent = 'As of ' + new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  await enterApp();
});
