// Admin (owner) journeys: the Thursday demo path (docs/DEMO.md) on fake data.
import { expect, test, type Page } from '@playwright/test';
import { openDialog, pick, signInAs, unique, WHO } from './fixtures';

test.beforeEach(async ({ page }) => {
  await signInAs(page, WHO.owner);
});

async function createOffer(page: Page, product = 'Pattern Pack (Program)'): Promise<string> {
  const title = unique('Offer');
  await page.goto('/studio/offers');
  const dialog = await openDialog(page, 'New offer');
  await dialog.getByRole('textbox', { name: 'Title' }).fill(title);
  await dialog.getByRole('textbox', { name: 'Price' }).fill('0');
  await dialog.getByRole('button', { name: 'Create offer' }).click();
  await expect(openItem(page, 'Open offer').getByRole('heading', { level: 2, name: title })).toBeVisible();
  await expectMarked(page, 'Offers', title);
  await page.getByRole('checkbox', { name: product }).check();
  await page.getByRole('button', { name: 'Save products' }).click();
  await expectSaved(page);
  return title;
}

/** Content library: New > type, name it, create. */
async function makeContent(page: Page, type: string, name: string): Promise<void> {
  await page.goto('/studio/library');
  if (type === 'Step') {
    await page.getByRole('radio', { name: /^Steps/ }).check();
    await page.getByRole('button', { name: 'New step' }).click();
  } else await page.getByRole('button', { name: type, exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox', { name: 'Name' }).fill(name);
  if (type === 'Link') await dialog.getByRole('textbox', { name: 'Web address' }).fill('https://example.com');
  await dialog.getByRole('button', { name: 'Create' }).click();
}

/** The item open beside its list (G58). */
const openItem = (page: Page, name: string) => page.getByRole('region', { name });

/** The list beside the open item knows it too: new things show without a reload. */
const expectMarked = (page: Page, list: string, name: string) =>
  expect(page.getByRole('list', { name: list }).getByRole('link', { name })).toHaveAttribute('aria-current', 'page');

const expectSaved = (page: Page) => expect(page.getByRole('status').filter({ hasText: /^Saved$/ }).last()).toBeVisible();

test('program: create, add lesson and step', async ({ page }) => {
  const title = unique('Program');
  await page.goto('/studio');
  const program = await openDialog(page, 'New program');
  await program.getByRole('textbox', { name: 'Title' }).fill(title);
  await program.getByRole('button', { name: 'Create program' }).click();
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();

  const lesson = await openDialog(page, 'Add lesson');
  await lesson.getByRole('textbox', { name: 'New lesson title' }).fill('Lesson one');
  await lesson.getByRole('button', { name: 'Create lesson' }).click();
  await expect(page.getByRole('heading', { level: 3, name: 'Lesson one' })).toBeVisible();

  const step = await openDialog(page, 'Add step');
  await step.getByRole('textbox', { name: 'New step title' }).fill('Step one');
  await step.getByRole('button', { name: 'Create step' }).click();
  await page.getByRole('link', { name: 'Step one' }).click();
  await expect(openItem(page, 'Open step').getByRole('heading', { level: 2, name: 'Step one' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 3, name: 'Lesson one' })).toBeVisible();
});

test('content library: make a link, use it in a step, delete is off while used', async ({ page }) => {
  const link = unique('Rope shop');
  const step = unique('Step');
  const make = async (type: string, name: string) => {
    await makeContent(page, type, name);
    await expect(openItem(page, 'Open content').getByRole('heading', { level: 2, name })).toBeVisible();
    await expectMarked(page, type === 'Step' ? 'Steps' : 'Files', name);
  };
  await make('Link', link);
  await expect(page.getByRole('button', { name: 'Delete for good' })).toBeEnabled();
  await make('Step', step);
  const picker = await openDialog(page, 'From library', 'Add from your library');
  await picker.getByRole('button', { name: `Add ${link}` }).click();
  await expect(page.getByRole('status').filter({ hasText: /^Added$/ }).last()).toBeVisible();

  await page.goto(`/studio/library?q=${encodeURIComponent(link)}`);
  await page.getByRole('link', { name: link }).click();
  await expect(openItem(page, 'Open content').getByRole('link', { name: step })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Delete for good' })).toBeDisabled();
  // "Used in" opens the step: the list moves to steps, the step is marked.
  await openItem(page, 'Open content').getByRole('link', { name: step }).click();
  await expect(page.getByRole('radio', { name: /^Steps/ })).toBeChecked();
  await expect(page.getByRole('list', { name: 'Steps' }).getByRole('link', { name: step })).toHaveAttribute('aria-current', 'page');
});

test('content library: items replace each other beside the list; unsaved edits ask first', async ({ page }) => {
  await page.goto('/studio/library');
  const pane = openItem(page, 'Open content');
  await page.getByRole('searchbox', { name: 'Search' }).fill('a');
  const rows = page.getByRole('list', { name: 'Files' }).getByRole('link');
  for (const i of [0, 1]) {
    await rows.nth(i).click();
    await expect(rows.nth(i)).toHaveAttribute('aria-current', 'page');
    await expect(rows.and(page.locator('[aria-current]'))).toHaveCount(1);
    await expect(pane.getByRole('button', { name: 'Delete for good' })).toBeVisible();
  }
  await expect(page.getByRole('searchbox', { name: 'Search' })).toHaveValue('a');

  await page.goto('/studio/library/resources/res-safety-pdf');
  await pane.getByRole('textbox', { name: 'Tags' }).fill('changed');
  await rows.nth(0).click();
  const question = page.getByRole('dialog', { name: 'Leave without saving?' }).or(page.getByRole('alertdialog', { name: 'Leave without saving?' }));
  await question.getByRole('button', { name: 'Stay' }).click();
  await expect(page).toHaveURL(/res-safety-pdf$/);
  await expect(pane.getByRole('textbox', { name: 'Tags' })).toHaveValue('changed');
  await rows.nth(0).click();
  await question.getByRole('button', { name: 'Leave' }).click();
  await expect(page).not.toHaveURL(/res-safety-pdf$/);
});

test('site page: add section, publish, live', async ({ page }) => {
  await page.goto('/studio/site/pages/page-alexander-about');
  const sections = page.getByRole('list', { name: 'Sections' }).getByRole('listitem');
  const before = await sections.count();
  await pick(page, 'Add section', 'FAQ');
  await expect(sections).toHaveCount(before + 1);
  const faq = await openDialog(page, 'Edit FAQ', 'FAQ');
  await faq.getByRole('button', { name: 'Add question' }).click();
  await faq.getByRole('textbox', { name: 'Question' }).fill('For beginners?');
  await faq.getByRole('textbox', { name: 'Answer' }).fill('Yes.');
  await faq.getByRole('button', { name: 'Save section' }).click();
  await expect(faq).toHaveCount(0);
  // "Publish" first time, "Publish changes" once live; gone when there is nothing to publish.
  const publish = page.getByRole('button', { name: /^Publish( changes)?$/ });
  await publish.click();
  await expect(publish).toHaveCount(0);
  await page.goto('/about');
  await expect(page.getByRole('heading', { name: 'About Alexander' })).toBeVisible();
  await expect(page.getByText('For beginners?')).toBeVisible();
});

test('navigation: add header link', async ({ page }) => {
  const label = unique('Link');
  await page.goto('/studio/site/navigation');
  // Row 1 = seed "Blog", row 2 = the new one.
  await page.getByRole('button', { name: 'Add header link' }).click();
  await page.getByRole('textbox', { name: 'Label' }).nth(1).fill(label);
  await page.getByRole('textbox', { name: 'Link' }).nth(1).fill('/about');
  await page.getByRole('button', { name: 'Save navigation' }).click();
  await expectSaved(page);
  await page.goto('/');
  await expect(page.getByRole('navigation', { name: 'Alexander', exact: true }).getByRole('link', { name: label })).toBeVisible();
});

test('blog: turn off, posts and links gone; turn on, back', async ({ page }) => {
  const menuLink = page.getByRole('navigation', { name: 'Alexander', exact: true }).getByRole('link', { name: 'Blog' });
  const turn = async (to: 'on' | 'off') => {
    await page.goto('/studio/site');
    await page.getByRole('radio', { name: 'Blog posts' }).check();
    await page.getByRole('button', { name: `Turn ${to}` }).click();
    await expect(page.getByRole('button', { name: to === 'on' ? 'Turn off' : 'Turn on' })).toBeVisible();
  };
  await turn('off');
  await page.goto('/');
  await expect(menuLink).toHaveCount(0);
  await page.goto('/blog');
  await expect(page.getByRole('heading', { level: 1, name: 'Blog' })).toHaveCount(0);

  await turn('on');
  await page.goto('/');
  await expect(menuLink).toBeVisible();
  await page.goto('/blog');
  await expect(page.getByRole('heading', { level: 1, name: 'Blog' })).toBeVisible();
});

test('branding: change accent colour', async ({ page }) => {
  await page.goto('/studio/branding');
  await page.getByRole('textbox', { name: 'Accent', exact: true }).fill('#7a3a1c');
  await page.getByRole('button', { name: 'Save branding' }).click();
  await expectSaved(page);
  await page.reload();
  await expect(page.getByRole('textbox', { name: 'Accent', exact: true })).toHaveValue('#7a3a1c');
});

test('offer and coupon', async ({ page }) => {
  await createOffer(page);
  const code = `E2E${Date.now().toString(36).toUpperCase()}`;
  await page.goto('/studio/coupons');
  const dialog = await openDialog(page, 'New coupon');
  await dialog.getByRole('textbox', { name: 'Code' }).fill(code);
  await dialog.getByRole('textbox', { name: 'Discount' }).fill('20');
  await dialog.getByRole('button', { name: 'Create coupon' }).click();
  await expect(openItem(page, 'Open coupon').getByRole('heading', { level: 2, name: code })).toBeVisible();
  await expectMarked(page, 'Coupons', code);
});

test('people: add, grant, revoke', async ({ page }) => {
  const offer = await createOffer(page);
  const name = unique('Person');
  const email = `${name.replace(/\W+/g, '-').toLowerCase()}@example.test`;
  await page.goto('/studio/people');
  const dialog = await openDialog(page, 'Add person');
  await dialog.getByRole('textbox', { name: 'Name' }).fill(name);
  await dialog.getByRole('textbox', { name: 'Email' }).fill(email);
  await dialog.getByRole('combobox', { name: 'Offer' }).selectOption({ label: offer });
  await dialog.getByRole('button', { name: 'Add person' }).click();
  await expect(dialog.getByRole('textbox', { name: /sign-in link/i })).toBeVisible();
  await dialog.getByRole('button', { name: 'Close' }).click();

  await page.getByRole('searchbox', { name: 'Search' }).fill(email);
  await page.getByRole('list', { name: 'People' }).getByRole('link', { name: email }).click();
  await expect(openItem(page, 'Open person').getByRole('heading', { level: 2, name })).toBeVisible();
  await page.getByRole('combobox', { name: 'Offer' }).selectOption({ label: offer });
  const access = page.getByRole('table', { name: 'Access' });
  await expect(access.getByRole('row').filter({ hasText: 'Pattern Pack' })).toHaveCount(1);

  await access.getByRole('button', { name: 'Revoke' }).first().click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Revoke' }).click();
  await expect(access.getByText('No access yet.')).toBeVisible();

  await page.getByRole('combobox', { name: 'Offer' }).selectOption({ label: offer });
  await page.getByRole('button', { name: 'Grant' }).click();
  await expect(access.getByRole('row').filter({ hasText: 'Pattern Pack' })).toHaveCount(1);
});

test('team: invite, change role, remove', async ({ page }) => {
  const name = unique('Helper');
  const email = `${name.replace(/\W+/g, '-').toLowerCase()}@example.test`;
  await page.goto('/studio/team');
  const dialog = await openDialog(page, 'Add to team');
  await dialog.getByRole('textbox', { name: 'Name' }).fill(name);
  await dialog.getByRole('textbox', { name: 'Email' }).fill(email);
  await dialog.getByRole('combobox', { name: 'Role', exact: true }).selectOption('Support');
  await dialog.getByRole('button', { name: 'Add to team' }).click();
  await expect(dialog.getByRole('textbox', { name: /sign-in link/i })).toBeVisible();
  await dialog.getByRole('button', { name: 'Close' }).click();
  const row = page.getByRole('row').filter({ hasText: email });
  await expect(row).toContainText('Support');

  await row.getByRole('combobox').selectOption('Admin');
  await row.getByRole('button', { name: 'Save' }).click();
  await expect(row.getByRole('combobox')).toHaveValue('owner');

  await row.getByRole('button', { name: 'Remove' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Remove' }).click();
  await expect(row).toHaveCount(0);
});

test('front page: own text shows on the front page of the organization', async ({ page }) => {
  const text = unique('Calm classes');
  await page.goto('/studio/front-page');
  await page.getByRole('textbox', { name: 'Text' }).fill(text);
  await page.getByRole('button', { name: 'Save text' }).click();
  await expect(page.getByText('Saved')).toBeVisible();
  await page.goto(new URL('/', page.url().replace('alexander.', 'discover.')).href);
  await expect(page.getByText(text)).toBeVisible();
});

test('spaces: an admin creates one; it starts as a draft', async ({ page }) => {
  const name = unique('Evening');
  await page.goto('/studio/front-page');
  await page.getByRole('link', { name: 'shared Studio' }).click();
  await expect(page).toHaveURL(/discover\..*\/studio\/communities$/);
  await page.getByRole('link', { name: 'Spaces' }).click();
  const dialog = await openDialog(page, 'New space');
  await dialog.getByRole('textbox', { name: 'Space name' }).fill(name);
  await dialog.getByRole('button', { name: 'Create space' }).click();
  await expect(page.getByRole('heading', { name })).toBeVisible();
  await expect(page.getByText('Draft', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Publish' })).toBeVisible();
});

test('community group: create, rename in the menu, delete', async ({ page }) => {
  const title = unique('Group');
  await page.goto('/studio/communities');
  const dialog = await openDialog(page, 'New group');
  await dialog.getByRole('textbox', { name: 'Title' }).fill(title);
  await dialog.getByRole('button', { name: 'Create group' }).click();
  await expect(dialog).toHaveCount(0);
  const row = page.getByRole('list', { name: 'Groups' }).getByRole('listitem').filter({ hasText: title });
  await expect(row).toBeVisible();
  await pick(page, `More for ${title}`, 'Edit');
  await page.getByRole('dialog').getByRole('textbox', { name: 'Title' }).fill(`${title} renamed`);
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click();
  await expect(row).toContainText('renamed');
  await pick(page, `More for ${title} renamed`, 'Delete');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
  await expect(row).toHaveCount(0);
});

/** Adds "Chapter 1" on 7 January 2030 from the club's calendar. */
async function addMeeting(page: Page, { repeat }: { repeat?: string } = {}) {
  await page.goto(`${new URL(page.url()).pathname}?month=2030-01`);
  await page.getByRole('link', { name: 'Add meeting, January 7, 2030' }).click();
  const dialog = page.getByRole('dialog', { name: 'New meeting' });
  await dialog.getByRole('textbox', { name: 'Title' }).fill('Chapter 1');
  await dialog.getByLabel('Join link (https)').fill('https://zoom.us/j/1');
  if (repeat) await dialog.getByLabel('Repeat', { exact: true }).selectOption(repeat);
  await dialog.getByRole('button', { name: 'Add meeting' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('table', { name: 'January 2030' }).getByRole('link', { name: /Chapter 1/ }).first()).toBeVisible();
}

test('club: create, publish, meetings, delete', async ({ page }) => {
  const title = unique('Club');
  await page.goto('/studio/clubs');
  const dialog = await openDialog(page, 'New club');
  await dialog.getByRole('textbox', { name: 'Title' }).fill(title);
  await dialog.getByRole('button', { name: 'Create club' }).click();
  await expect(openItem(page, 'Open club').getByRole('heading', { level: 2, name: title })).toBeVisible();
  await expectMarked(page, 'Clubs', title);
  await page.getByRole('button', { name: 'Publish club' }).click();
  await expect(page.getByRole('button', { name: 'Publish club' })).toHaveCount(0);

  // Calendar: a day adds a meeting, a meeting opens to change it.
  await addMeeting(page, { repeat: 'weekly' });
  const calendar = page.getByRole('table', { name: 'January 2030' });
  await expect(calendar.getByRole('link', { name: /Chapter 1/ })).toHaveCount(4);
  await calendar.getByRole('link', { name: /Chapter 1/ }).nth(1).click();
  const edit = page.getByRole('dialog', { name: 'Edit meeting' });
  await edit.getByRole('textbox', { name: 'Title' }).fill('Chapter 2');
  await edit.getByRole('button', { name: 'Save' }).click();
  await expect(edit).toHaveCount(0);
  await expect(calendar.getByRole('link', { name: /Chapter 2/ })).toHaveCount(1);
  await expect(calendar.getByRole('link', { name: /Chapter 1/ })).toHaveCount(3);

  const tabs = page.getByRole('navigation', { name: 'Club', exact: true });
  await tabs.getByRole('link', { name: 'Members' }).click();
  await expect(page.getByText('Nobody joined yet')).toBeVisible();
  await tabs.getByRole('link', { name: 'Settings' }).click();
  await expect(page.getByRole('button', { name: 'Save details' })).toBeVisible();
  await pick(page, `More for ${title}`, 'Delete club');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete club' }).click();
  await expect(page).toHaveURL(/\/studio\/clubs$/);
  await expect(page.getByRole('link', { name: new RegExp(title) })).toHaveCount(0);
});

test('club: paid, joined by buying', async ({ page, browser }) => {
  const title = unique('Paid club');
  await page.goto('/studio/clubs');
  const dialog = await openDialog(page, 'New club');
  await dialog.getByRole('textbox', { name: 'Title' }).fill(title);
  await dialog.getByRole('button', { name: 'Create club' }).click();
  await page.getByRole('button', { name: 'Publish club' }).click();
  await expect(page.getByRole('button', { name: 'Publish club' })).toHaveCount(0);
  await createOffer(page, `${title} (Club)`);
  await page.getByRole('button', { name: 'Publish', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Publish', exact: true })).toBeHidden();

  const member = await (await browser.newContext()).newPage();
  await signInAs(member, WHO.student);
  await member.goto(new URL('/', page.url()).href);
  await member.getByRole('region', { name: 'Also available' }).getByRole('link', { name: title }).click();
  await expect(member.getByRole('heading', { level: 1, name: title })).toBeVisible();
  await expect(member.getByRole('button', { name: 'Join club' })).toHaveCount(0);
  const clubPage = member.url();
  await member.locator('a[href*="/checkout/"]').first().click();
  await member.getByRole('checkbox', { name: /right of withdrawal/ }).check();
  await member.getByRole('button', { name: 'Get access' }).click();
  await expect(member.getByRole('heading', { level: 1, name: 'Thank you!' })).toBeVisible();
  await member.getByRole('link', { name: 'Open what you bought' }).click();
  await expect(member).toHaveURL(clubPage);
  await expect(member.getByRole('button', { name: 'Leave club' })).toBeVisible();
  await member.context().close();
});

test('club: a member joins, RSVPs, leaves', async ({ page, browser }) => {
  const title = unique('Book club');
  await page.goto('/studio/clubs');
  const dialog = await openDialog(page, 'New club');
  await dialog.getByRole('textbox', { name: 'Title' }).fill(title);
  await dialog.getByRole('button', { name: 'Create club' }).click();
  await page.getByRole('button', { name: 'Publish club' }).click();
  await expect(page.getByRole('button', { name: 'Publish club' })).toHaveCount(0);
  await addMeeting(page);

  const context = await browser.newContext();
  const member = await context.newPage();
  await signInAs(member, WHO.student);
  // Found on Discover (Clubs tab), opened on the space.
  const discover = new URL(page.url());
  discover.hostname = 'discover.localhost';
  await member.goto(discover.origin);
  await member.getByRole('group', { name: 'Spaces' }).getByRole('button', { name: /alexander/i }).click();
  await member.getByRole('tab', { name: 'Clubs' }).click();
  await expect(member.getByText(title, { exact: true })).toBeVisible();
  // On the space page: what the member does not have yet is on offer.
  await member.goto(new URL('/', page.url()).href);
  await member.getByRole('region', { name: 'Also available' }).getByRole('link', { name: title }).click();
  await expect(member.getByText('Join to see meeting dates')).toBeVisible();
  await member.getByRole('button', { name: 'Join club' }).click();
  await expect(member.getByRole('list', { name: 'Upcoming meetings' })).toBeVisible();

  // Studio writes to the members; a member turns club messages off and is no longer written to.
  await page.getByRole('navigation', { name: 'Club', exact: true }).getByRole('link', { name: 'Email' }).click();
  await page.getByRole('textbox', { name: 'Subject' }).fill('Next book');
  await page.getByRole('textbox', { name: 'Message' }).fill('We read on in January.');
  await page.getByRole('button', { name: 'Send a test to me' }).click();
  await expect(page.getByText('Test sent to your email')).toBeVisible();
  await page.getByRole('button', { name: 'Send to 1 member' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Send' }).click();
  await expect(page.getByRole('list', { name: 'Sent emails' }).getByText(/1 sent/)).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Subject' })).toHaveValue('');
  // The input itself is drawn over by the switch: press its label.
  await member.getByText('Club messages', { exact: true }).click();
  await member.getByRole('button', { name: 'Save email settings' }).click();
  await expect(member.getByText('Email settings saved')).toBeVisible();
  await member.reload();
  await expect(member.getByRole('switch', { name: 'Club messages' })).not.toBeChecked();
  await expect(member.getByRole('switch', { name: 'Meeting reminders' })).toBeChecked();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Send to 0 members' })).toBeDisabled();

  const club = new URL(member.url()).pathname;
  await member.goto(`${club}?month=2030-01`);
  await member.getByRole('table', { name: 'January 2030' }).getByRole('link', { name: /Chapter 1/ }).click();
  await member.getByRole('button', { name: 'RSVP', exact: true }).click();
  await expect(member.getByRole('button', { name: 'Cancel RSVP' })).toBeVisible();
  await expect(member.getByText(/1 going/)).toBeVisible();
  const file = await member.request.get(`${new URL(member.url()).pathname}/event.ics`);
  expect(file.headers()['content-type']).toContain('text/calendar');

  // Home (G35): from the top bar to the organization's address, and from there back to the meeting.
  await member.getByRole('banner').getByRole('link', { name: 'Home' }).click();
  await expect(member).toHaveURL(/\/\/discover\.localhost:\d+\/home$/);
  await expect(member.getByRole('region', { name: /^(Also yours|Yours)$/ }).getByRole('link', { name: title })).toBeVisible();
  await member.getByRole('navigation', { name: 'View' }).getByRole('link', { name: 'Calendar' }).click();
  await expect(member).toHaveURL(/\/home\/calendar$/);
  await member.goto(`${member.url()}?month=2030-01`);
  await member.getByRole('table', { name: 'January 2030' }).getByRole('link', { name: new RegExp(`Chapter 1 \\(${title}\\)`) }).click();
  await expect(member).toHaveURL(new RegExp(`//alexander\\.localhost:\\d+${club}/meetings/`));
  await expect(member.getByRole('button', { name: 'Cancel RSVP' })).toBeVisible();

  await member.goto('/');
  await member.getByRole('list', { name: 'Yours' }).getByRole('link', { name: title }).click();
  await member.getByRole('button', { name: 'Leave club' }).click();
  await member.getByRole('alertdialog').getByRole('button', { name: 'Leave club' }).click();
  await expect(member.getByRole('button', { name: 'Join club' })).toBeVisible();
  await expect(member.getByText('Join to see meeting dates')).toBeVisible();
  const clubPage = member.url();
  await context.close();

  // A visitor makes a free account from the club and comes back to it signed in (G36).
  const fresh = await browser.newContext();
  const visitor = await fresh.newPage();
  await visitor.goto(clubPage);
  await visitor.getByRole('main').getByRole('link', { name: 'Join free' }).click();
  const email = `visitor-${Date.now()}@example.com`;
  await visitor.getByRole('textbox', { name: 'Email' }).fill(email);
  await visitor.getByRole('button', { name: 'Join free' }).click();
  await expect(visitor.getByRole('heading', { name: 'Check your email' })).toBeVisible();
  await visitor.getByRole('link', { name: 'Read it here (sample data)' }).click();
  await expect(visitor.getByText(`to ${email}`).first()).toBeVisible();
  await visitor.getByRole('link', { name: /^Open \/claim\// }).first().click();
  await expect(visitor).toHaveURL(/\/claim\//);
  await visitor.getByRole('main').getByRole('button').click();
  await visitor.getByLabel('New password').fill('long-enough-password');
  await visitor.getByLabel('Repeat password').fill('long-enough-password');
  await visitor.getByRole('main').getByRole('button').click();
  await visitor.getByLabel('Your name').fill('Vera');
  await visitor.getByRole('button', { name: 'Continue' }).click();
  await expect(visitor).toHaveURL(clubPage);
  await expect(visitor.getByRole('button', { name: 'Join club' })).toBeVisible();
  await fresh.close();
});

test('studio menu: last link stays inside the side column on a short window', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 500 });
  await page.goto('/studio');
  const side = page.getByRole('complementary').filter({ has: page.getByRole('navigation', { name: 'Studio' }) });
  const last = side.getByRole('link').last();
  await last.scrollIntoViewIfNeeded();
  const [column, link] = [await side.boundingBox(), await last.boundingBox()];
  expect(link!.y + link!.height).toBeLessThanOrEqual(column!.y + column!.height);
});

test('preview: use as member hides Studio, banner leads back', async ({ page }) => {
  await page.goto('/');
  const menu = page.getByRole('button', { name: /^Account:/ });
  await menu.click();
  await expect(page.getByRole('link', { name: 'Studio' })).toBeVisible();
  await page.getByRole('button', { name: 'Use as member' }).click();
  const banner = page.getByRole('status').filter({ hasText: 'Viewing as member' });
  await expect(banner).toBeVisible();
  await menu.click();
  await expect(page.getByRole('link', { name: 'Studio' })).toHaveCount(0);
  await page.getByRole('button', { name: 'See as someone who hasn’t paid' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'hasn’t paid' })).toBeVisible();
  await page.getByRole('button', { name: 'Switch back' }).first().click();
  await expect(page.getByRole('status').filter({ hasText: 'Viewing as' })).toHaveCount(0);
  await page.goto('/studio');
  await expect(page.getByRole('navigation', { name: 'Studio' })).toBeVisible();
});

test('member library: owner turns it on and shows one link; a student finds it, a visitor does not', async ({ page, browser }) => {
  const link = unique('Rope care');
  await makeContent(page, 'Link', link);
  await page.getByRole('combobox', { name: 'Member library' }).selectOption({ label: 'Show in library' });
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('status').filter({ hasText: /^Saved$/ }).last()).toBeVisible();
  await page.goto('/studio/library');
  await page.getByRole('button', { name: 'Turn on' }).click();
  await expect(page.getByRole('button', { name: 'Turn off' })).toBeVisible();

  const other = await (await browser.newContext()).newPage();
  await other.goto('/library');
  await expect(other.getByText('For members only')).toBeVisible();
  await signInAs(other, WHO.student);
  await other.getByRole('link', { name: 'Library', exact: true }).first().click();
  await other.getByRole('searchbox', { name: 'Search' }).fill(link);
  await other.getByRole('button', { name: 'Search' }).click();
  await other.getByRole('link', { name: link }).click();
  await expect(other.getByRole('heading', { level: 1, name: link })).toBeVisible();
  await other.context().close();
});
