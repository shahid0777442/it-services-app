const $ = (id) => document.getElementById(id);
$('year').textContent = new Date().getFullYear();

async function loadPage() {
  try {
    const [info, services] = await Promise.all(
      ['/api/info', '/api/services'].map((u) => fetch(u).then((r) => r.json())),
    );
    document.title = info.companyName;
    document.querySelectorAll('[data-company]').forEach((el) => { el.textContent = info.companyName; });
    $('email').textContent = info.contactEmail;
    $('email').href = `mailto:${info.contactEmail}`;
    $('service-list').replaceChildren(...services.map((s) => {
      const card = document.createElement('article');
      card.className = 'card';
      const title = document.createElement('h3');
      title.textContent = s.name;
      const text = document.createElement('p');
      text.textContent = s.text;
      card.append(title, text);
      return card;
    }));
  } catch {
    $('service-list').textContent = 'Could not load services. Please refresh.';
  }
}

$('contact-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.target;
  const status = $('form-status');
  status.textContent = 'Sending...';
  try {
    const res = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    });
    const data = await res.json();
    status.textContent = res.ok ? 'Thank you. Your message was received.' : data.error;
    if (res.ok) form.reset();
  } catch {
    status.textContent = 'Network error. Please try again.';
  }
});

loadPage();
