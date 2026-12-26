/* Settings for the website's two forms: the booking dialog (anetazo-booking.js) and the contact form
   (anetazo-contact.js). Both email what visitors send to the team's inbox through Web3Forms.

   key: the Web3Forms access key for contact@anetazo.com. To get it, go to https://web3forms.com, enter
        contact@anetazo.com, and the key arrives in that inbox. Paste it between the quotes below.
        The key is public by design: it can only send to the inbox it was made for.
        While it is empty:
        - the booking dialog shows its confirmation but sends nothing (DEMO MODE in the browser console);
        - the contact form opens the visitor's own email app with the message filled in. */
window.ANETAZO_FORMS = {
  endpoint: 'https://api.web3forms.com/submit',
  key: '',
  inbox: 'contact@anetazo.com'
};
