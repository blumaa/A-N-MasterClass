// Admin (owner) journeys: the Thursday demo path (docs/DEMO.md) on fake data.
import { expect, test, type Page } from '@playwright/test';
import { signInAs, unique, WHO } from './fixtures';

test.beforeEach(async ({ page }) => {
  await signInAs(page, WHO.owner);
});

async function createOffer(page: Page, product = 'Pattern Pack (Program)'): Promise<string> {
  const title = unique('Offer');
  await page.goto('/studio/offers');
  await page.getByRole('textbox', { name: 'Title' }).fill(title);
  await page.getByRole('textbox', { name: 'Price' }).fill('0');
  await page.getByRole('button', { name: 'Create offer' }).click();
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
  await page.getByRole('checkbox', { name: product }).check();
  await page.getByRole('button', { name: 'Save products' }).click();
  await expectSaved(page);
  return title;
}

const expectSaved = (page: Page) => expect(page.getByRole('status').filter({ hasText: /^Saved$/ }).last()).toBeVisible();

test('program: create, add lesson and step', async ({ page }) => {
  const title = unique('Program');
  await page.goto('/studio');
  await page.getByRole('textbox', { name: 'Title' }).fill(title);
  await page.getByRole('button', { name: 'Create program' }).click();
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();

  await page.getByRole('textbox', { name: 'New lesson title' }).fill('Lesson one');
  await page.getByRole('button', { name: 'Add lesson' }).click();
  await expect(page.getByRole('heading', { level: 3, name: 'Lesson one' })).toBeVisible();

  await page.getByRole('textbox', { name: 'New step title' }).fill('Step one');
  await page.getByRole('button', { name: 'Add step' }).click();
  await expect(page.getByRole('link', { name: 'Step one' })).toBeVisible();
});

test('content library: make a link, use it in a step, delete is off while used', async ({ page }) => {
  const link = unique('Rope shop');
  const step = unique('Step');
  const make = async (type: string, name: string) => {
    await page.goto('/studio/library');
    await page.getByRole('combobox', { name: 'Type' }).selectOption({ label: type });
    await page.getByRole('textbox', { name: 'Name' }).fill(name);
    await page.getByRole('button', { name: 'Create' }).click();
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
  };
  await make('Link', link);
  await expect(page.getByRole('button', { name: 'Delete for good' })).toBeEnabled();
  await make('Step', step);
  await page.getByText('Pick from your library').click();
  await page.getByRole('button', { name: `Add ${link}` }).click();
  await expect(page.getByRole('status').filter({ hasText: /^Added$/ }).last()).toBeVisible();

  await page.goto(`/studio/library?q=${encodeURIComponent(link)}`);
  await page.getByRole('link', { name: link }).click();
  await expect(page.getByRole('link', { name: step })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Delete for good' })).toBeDisabled();
});

test('site page: add section, publish, live', async ({ page }) => {
  await page.goto('/studio/site/pages/page-alexander-about');
  const sections = page.getByRole('heading', { level: 3 });
  const before = await sections.count();
  await page.getByRole('button', { name: 'Add section' }).click();
  await expect(sections).toHaveCount(before + 1);
  // "Publish" first time, "Publish changes" once live.
  await page.getByRole('button', { name: /^Publish( changes)?$/ }).click();
  await expect(page.getByRole('button', { name: 'Publish changes' })).toBeVisible();
  await page.goto('/about');
  await expect(page.getByRole('heading', { name: 'About Alexander' })).toBeVisible();
});

test('navigation: add header link', async ({ page }) => {
  const label = unique('Link');
  await page.goto('/studio/site/navigation');
  // Row 2 = empty header row (row 1 = seed "Blog").
  await page.getByRole('textbox', { name: 'Label' }).nth(1).fill(label);
  await page.getByRole('textbox', { name: 'Link' }).nth(1).fill('/about');
  await page.getByRole('button', { name: 'Save navigation' }).click();
  await expectSaved(page);
  await page.goto('/');
  await expect(page.getByRole('navigation', { name: 'Alexander', exact: true }).getByRole('link', { name: label })).toBeVisible();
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
  await page.getByRole('textbox', { name: 'Code' }).fill(code);
  await page.getByRole('textbox', { name: 'Discount' }).fill('20');
  await page.getByRole('button', { name: /Create coupon/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: code })).toBeVisible();
});

test('people: add, grant, revoke', async ({ page }) => {
  const offer = await createOffer(page);
  const name = unique('Person');
  const email = `${name.replace(/\W+/g, '-').toLowerCase()}@example.test`;
  await page.goto('/studio/people');
  await page.getByRole('textbox', { name: 'Name' }).fill(name);
  await page.getByRole('textbox', { name: 'Email' }).fill(email);
  await page.getByRole('combobox', { name: 'Offer' }).selectOption({ label: offer });
  await page.getByRole('button', { name: 'Add person' }).click();
  await expect(page.getByText(/sign-in link/i).first()).toBeVisible();

  await page.getByRole('row').filter({ hasText: email }).getByRole('link', { name: 'Manage' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(name);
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
  await page.getByRole('textbox', { name: 'Name' }).fill(name);
  await page.getByRole('textbox', { name: 'Email' }).fill(email);
  await page.getByRole('combobox', { name: 'Role', exact: true }).selectOption('Support');
  await page.getByRole('button', { name: 'Add to team' }).click();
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
  await page.getByRole('textbox', { name: 'Space name' }).fill(name);
  await page.getByRole('button', { name: 'Create space' }).click();
  await expect(page.getByRole('heading', { name })).toBeVisible();
  await expect(page.getByText('Draft', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Publish' })).toBeVisible();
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
  await page.getByRole('textbox', { name: 'Title' }).fill(title);
  await page.getByRole('button', { name: 'Create club' }).click();
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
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
  await page.getByRole('button', { name: 'Delete club' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete club' }).click();
  await expect(page).toHaveURL(/\/studio\/clubs$/);
  await expect(page.getByRole('link', { name: new RegExp(title) })).toHaveCount(0);
});

test('club: paid, joined by buying', async ({ page, browser }) => {
  const title = unique('Paid club');
  await page.goto('/studio/clubs');
  await page.getByRole('textbox', { name: 'Title' }).fill(title);
  await page.getByRole('button', { name: 'Create club' }).click();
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
  await page.getByRole('textbox', { name: 'Title' }).fill(title);
  await page.getByRole('button', { name: 'Create club' }).click();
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
  await page.goto('/studio/library');
  await page.getByRole('combobox', { name: 'Type' }).selectOption({ label: 'Link' });
  await page.getByRole('textbox', { name: 'Name' }).fill(link);
  await page.getByRole('button', { name: 'Create' }).click();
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
