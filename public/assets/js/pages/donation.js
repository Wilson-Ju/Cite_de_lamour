import { parseDonationAmount, bankAmount, donationMessage } from '../features/interac.js';

const form = document.getElementById('donationForm');
const fields = document.getElementById('donationFields');
const amount = document.getElementById('donationAmount');
const status = document.getElementById('donationStatus');
const availability = document.getElementById('donationAvailability');
const availabilityMessage = document.getElementById('donationAvailabilityMessage');
const unavailableContact = document.getElementById('donationUnavailableContact');
const retry = document.getElementById('donationRetry');
const instructions = document.getElementById('donationInstructions');
const copyFeedback = document.getElementById('donationCopyFeedback');
const submit = form.querySelector('button[type="submit"]');
let busy = false;

async function fetchInstructions() {
  // Only public receiving instructions are requested. Donor inputs are never sent.
  const response = await fetch(form.action, {
    method: 'GET',
    cache: 'no-store',
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(15000),
  });
  const config = await response.json().catch(() => null);
  if (!response.ok || config?.ok !== true || config.method !== 'interac' || config.currency !== 'CAD'
      || typeof config.recipient?.name !== 'string' || !config.recipient.name.trim()
      || typeof config.recipient?.email !== 'string' || !config.recipient.email.includes('@')
      || ![true, false, null].includes(config.autodeposit)) {
    throw new Error('Coordonnées Interac indisponibles');
  }
  return config;
}

function setReady() {
  fields.disabled = false;
  retry.hidden = true;
  unavailableContact.hidden = true;
  availability.dataset.state = 'ready';
  availabilityMessage.textContent = 'Préparez les instructions ci-dessous, puis effectuez votre virement depuis votre application bancaire.';
}

function setUnavailable() {
  fields.disabled = true;
  instructions.hidden = true;
  retry.hidden = false;
  unavailableContact.hidden = false;
  availability.dataset.state = 'unavailable';
  availabilityMessage.textContent = 'Les coordonnées Interac sont momentanément indisponibles. Réessayez ou contactez l’église.';
}

async function loadConfiguration() {
  if (busy) return;
  busy = true;
  retry.disabled = true;
  availabilityMessage.textContent = 'Chargement des coordonnées de virement…';
  try {
    await fetchInstructions();
    setReady();
    status.hidden = true;
  } catch {
    setUnavailable();
  } finally {
    busy = false;
    retry.disabled = false;
  }
}

function showInstructions(config, cents) {
  document.getElementById('interacRecipient').value = config.recipient.name;
  document.getElementById('interacEmail').value = config.recipient.email;
  document.getElementById('interacAmount').value = bankAmount(cents);
  document.getElementById('interacMessage').value = donationMessage(form.elements.prenom.value, form.elements.nom.value);
  const deposit = document.getElementById('interacDepositInstructions');
  if (config.autodeposit === true) {
    deposit.textContent = `Le dépôt automatique est activé. Aucune question de sécurité n’est nécessaire. Vérifiez que le nom affiché par votre banque est « ${config.recipient.name} ».`;
  } else if (config.autodeposit === false) {
    deposit.textContent = 'Le dépôt automatique n’est pas activé. Avant d’envoyer le virement, contactez l’église pour convenir d’une question et d’une réponse de sécurité par un autre moyen. Ne placez pas la réponse dans le message du virement.';
  } else {
    deposit.textContent = 'Vérifiez les instructions affichées par votre banque. Si une question de sécurité est demandée, contactez l’église pour convenir de la réponse par un autre moyen, avant d’envoyer le virement.';
  }
  instructions.hidden = false;
  copyFeedback.hidden = true;
  document.getElementById('donationInstructionsTitle').focus();
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (busy || fields.disabled) return;
  const cents = parseDonationAmount(amount.value);
  amount.setCustomValidity(cents === null ? 'Indiquez un montant positif, avec au maximum deux décimales (ex. : 25,50).' : '');
  if (!form.reportValidity()) return;

  busy = true;
  submit.disabled = true;
  fields.disabled = true;
  submit.textContent = 'Chargement des instructions…';
  form.setAttribute('aria-busy', 'true');
  instructions.hidden = true;
  status.hidden = true;
  // Refresh the receiving address before each recap, including after a correction.
  try {
    const config = await fetchInstructions();
    setReady();
    showInstructions(config, cents);
  } catch {
    setUnavailable();
    status.textContent = 'Impossible de préparer les instructions. Votre saisie est conservée ; réessayez le chargement des coordonnées.';
    status.dataset.state = 'error';
    status.hidden = false;
    status.focus();
  } finally {
    busy = false;
    submit.disabled = false;
    submit.textContent = 'Afficher les instructions Interac';
    form.removeAttribute('aria-busy');
  }
});

form.addEventListener('input', () => {
  amount.setCustomValidity('');
  status.hidden = true;
  instructions.hidden = true;
  copyFeedback.hidden = true;
});

document.querySelectorAll('[data-copy-target]').forEach(button => {
  button.addEventListener('click', async () => {
    const field = document.getElementById(button.dataset.copyTarget);
    try {
      await navigator.clipboard.writeText(field.value);
      copyFeedback.textContent = `${button.dataset.copyLabel} copié dans le presse-papiers.`;
    } catch {
      field.focus();
      field.select();
      copyFeedback.textContent = 'Copie automatique indisponible : le texte est sélectionné. Utilisez Copier sur votre appareil.';
    }
    copyFeedback.hidden = false;
  });
});

document.getElementById('donationEdit').addEventListener('click', () => {
  instructions.hidden = true;
  amount.focus();
});
retry.addEventListener('click', loadConfiguration);
loadConfiguration();
