import { announce, initSite } from './site.ts';
import { site } from './store.config.ts';

initSite();

const form = document.querySelector<HTMLFormElement>('[data-withdraw-form]')!;
const review = document.querySelector<HTMLElement>('[data-withdraw-review]')!;
const done = document.querySelector<HTMLElement>('[data-withdraw-done]')!;
const summary = document.querySelector<HTMLElement>('[data-withdraw-summary]')!;
const problem = document.querySelector<HTMLElement>('[data-withdraw-problem]')!;
const confirm = document.querySelector<HTMLButtonElement>('[data-withdraw-confirm]')!;
const edit = document.querySelector<HTMLButtonElement>('[data-withdraw-edit]')!;
const input = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
const values = () => ({
  name: input('name').value.trim(),
  email: input('email').value.trim(),
  order: input('order').value.trim(),
  items: input('items').value.trim(),
});

function setError(name: string, message: string) {
  form.querySelector<HTMLElement>(`[data-error="${name}"]`)!.textContent = message;
  input(name).toggleAttribute('aria-invalid', Boolean(message));
}

function show(section: HTMLElement) {
  for (const el of [form, review, done]) el.hidden = el !== section;
  section.querySelector<HTMLElement>('[tabindex="-1"], input')?.focus();
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const v = values();
  const errors: Record<string, string> = {
    name: v.name ? '' : 'Please enter your name.',
    email: v.email && input('email').validity.valid ? '' : 'Please enter a valid email address.',
    order: /^#?[A-Za-z0-9-]*\d[A-Za-z0-9-]*$/.test(v.order) ? '' : 'Please enter your order number, like #1001.',
  };
  for (const [key, message] of Object.entries(errors)) setError(key, message);
  const first = Object.keys(errors).find((key) => errors[key]);
  if (first) return input(first).focus();
  const rows = [['Name', v.name], ['Email', v.email], ['Order', v.order], ['Items', v.items || 'The whole order']];
  summary.replaceChildren(
    ...rows.map(([label, value]) => {
      const row = document.createElement('div');
      const dt = document.createElement('dt');
      const dd = document.createElement('dd');
      dt.textContent = label;
      dd.textContent = value;
      row.append(dt, dd);
      return row;
    }),
  );
  problem.replaceChildren();
  show(review);
});

edit.addEventListener('click', () => show(form));

confirm.addEventListener('click', async () => {
  if (confirm.disabled) return;
  confirm.disabled = edit.disabled = true;
  confirm.textContent = 'Sending…';
  problem.replaceChildren();
  const v = values();
  try {
    const response = await fetch('/api/withdraw', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(v),
    });
    if (!response.ok) throw new Error(`Withdrawal responded ${response.status}`);
    document.querySelector('[data-withdraw-sent-to]')!.textContent = v.email;
    show(done);
  } catch (error) {
    console.error('[esoterica]', error);
    // Never lose a withdrawal: offer the same statement as an ordinary email.
    const body = `I want to withdraw from my contract for this order.\n\nName: ${v.name}\nEmail: ${v.email}\nOrder: ${v.order}\nItems: ${v.items || 'the whole order'}`;
    const link = document.createElement('a');
    link.href = `mailto:${site.links.contactEmail}?subject=${encodeURIComponent(`Withdrawal: order ${v.order}`)}&body=${encodeURIComponent(body)}`;
    link.textContent = `email it to ${site.links.contactEmail}`;
    problem.append('This hasn’t been sent. Please ', link, ' instead. That counts as your withdrawal.');
    announce(problem.textContent ?? '');
  } finally {
    confirm.disabled = edit.disabled = false;
    confirm.textContent = 'Confirm withdrawal';
  }
});
