import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import AxeBuilder from '@axe-core/playwright'
import { expect, type Locator, type Page, test } from '@playwright/test'
import { DESIGNS } from '@vieo-io/ui/tokens'

/** Where the screenshots go. Each run overwrites the last. */
const SHOTS = process.env.GALLERY_SHOTS ?? join(import.meta.dirname, '..', 'shots')

/** Solid's dev build starts each diagnostic with its `[CODE]`. */
const DIAGNOSTIC = /^\[[A-Z][A-Z_]+\]/

/** WCAG 2.2 A and AA. axe's best-practice rules, such as every node sitting in a landmark, aren't held here. */
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

const SECTIONS = [
	'button',
	'icon',
	'tabs',
	'split-button',
	'listbox',
	'palette',
	'settings-search',
	'overlays',
	'empty-state',
	'editor-list',
]

/**
 * axe expects a scrollable region to take focus. An editor's list stays unfocusable so typing stays in the editor, and
 * the editor's arrow and page keys scroll it.
 */
const SCROLLED_FROM_THE_EDITOR = 'scrollable-region-focusable'

const TABLET = { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true }

for (const design of DESIGNS)
	for (const theme of ['light', 'dark'])
		test(`every component in ${design}, ${theme} renders with no Solid warning and no axe violation`, async ({
			page,
		}) => {
			const diagnostics: string[] = []
			page.on('console', (message) => {
				if (DIAGNOSTIC.test(message.text())) diagnostics.push(message.text())
			})
			const dir = join(SHOTS, `${design}-${theme}`)
			mkdirSync(dir, { recursive: true })
			await page.goto(`/?design=${design}&theme=${theme}`)
			await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
			await audit(page, 'page')

			for (const name of SECTIONS)
				await page
					.locator(`[data-component='${name}']`)
					.screenshot({ path: join(dir, `${name}.png`) })

			const overlays = page.locator("[data-component='overlays']")
			await overlays.evaluate((section) => section.scrollIntoView({ block: 'start' }))

			await page.getByRole('button', { name: 'Page actions' }).click()
			await expect(page.getByRole('menu')).toBeVisible()
			await audit(page, 'menu')
			await page.screenshot({ path: join(dir, 'menu.png') })
			await page.getByRole('menuitem', { name: 'Move to', exact: true }).hover()
			await expect(page.getByRole('menu', { name: 'Move to' })).toBeVisible()
			await audit(page, 'submenu')
			await page.screenshot({ path: join(dir, 'submenu.png') })
			await page.keyboard.press('Escape')
			await expect(page.getByRole('menu')).toHaveCount(0)

			await page.getByRole('button', { name: 'Workspaces' }).click()
			await expect(page.getByRole('group', { name: 'Shared with you' })).toBeVisible()
			await expect(page.getByText('Switching keeps this page open')).toBeVisible()
			await audit(page, 'menu with groups and a footer')
			await page.screenshot({ path: join(dir, 'menu-groups.png') })
			await page.keyboard.press('Escape')

			await page.getByRole('button', { name: 'View', exact: true }).click()
			await expect(page.getByRole('radiogroup', { name: 'Sidebar' })).toBeVisible()
			await audit(page, 'menu with a control row')
			await page.screenshot({ path: join(dir, 'menu-control.png') })
			await page.keyboard.press('Escape')

			await page.getByRole('button', { name: 'Share' }).click()
			await expect(page.getByRole('dialog', { name: 'Share' })).toBeVisible()
			await audit(page, 'popover')
			await page.screenshot({ path: join(dir, 'popover.png') })
			await page.keyboard.press('Escape')

			await page.getByRole('button', { name: 'Favourite' }).focus()
			await expect(page.getByRole('tooltip')).toBeVisible()
			await page.screenshot({ path: join(dir, 'tooltip.png') })
			await page.keyboard.press('Escape')

			await page.getByRole('button', { name: 'Open dialog' }).click()
			await expect(page.getByRole('dialog', { name: 'Delete this page?' })).toBeVisible()
			await audit(page, 'dialog')
			await page.screenshot({ path: join(dir, 'dialog.png') })
			await page.keyboard.press('Escape')
			await expect(page.getByRole('dialog')).toHaveCount(0)

			const list = await openSlashList(page)
			await audit(page, 'editor list', [SCROLLED_FROM_THE_EDITOR])
			await page.screenshot({ path: join(dir, 'editor-list-open.png') })
			await page.keyboard.press('PageDown')
			await expect
				.poll(() => list.getByRole('listbox').evaluate((box) => box.scrollTop))
				.toBeGreaterThan(0)
			await page.keyboard.press('Escape')

			const search = page.locator("[data-component='settings-search']")
			await search.getByRole('option', { name: /Text colour/ }).click()
			await expect(page.locator('#setting-text-colour')).toBeFocused()
			await expect(page.locator('#setting-text-colour')).toHaveClass(/vds-setting-pulse/)
			await audit(page, 'settings search')
			await search.screenshot({ path: join(dir, 'settings-search-revealed.png') })

			await page.getByRole('combobox', { name: 'Commands' }).fill('note')
			await page
				.locator("[data-component='palette']")
				.screenshot({ path: join(dir, 'palette-filtered.png') })

			expect.soft(diagnostics, 'Solid dev diagnostics').toEqual([])
		})

for (const design of DESIGNS)
	for (const theme of ['light', 'dark'])
		test(`the editor's / list draws as the Menu does, in ${design}, ${theme}`, async ({
			page,
		}) => {
			await page.goto(`/?design=${design}&theme=${theme}`)
			await page.getByRole('button', { name: 'Page actions' }).focus()
			await page.keyboard.press('Enter')
			const menu = await menuLook(page.getByRole('menu'), page.getByRole('menuitem').first())
			const maxHeight = await page
				.getByRole('menu')
				.evaluate((box) => getComputedStyle(box).maxHeight)
			await page.keyboard.press('Escape')
			const list = await openSlashList(page)
			expect(await menuLook(list, list.locator('li[aria-selected=true]'))).toEqual(menu)
			expect(
				await list.getByRole('listbox').evaluate((box) => getComputedStyle(box).maxHeight),
			).toBe(maxHeight)
		})

for (const design of DESIGNS)
	test(`a disabled button draws the same whatever its variant, in ${design}`, async ({
		page,
	}) => {
		await page.goto(`/?design=${design}`)
		const look = (name: string) =>
			page.getByRole('button', { name, exact: true }).evaluate((button) => {
				const style = getComputedStyle(button)
				return [style.backgroundColor, style.borderTopColor, style.color]
			})
		const plain = await look('Disabled')
		expect(await look('Publish')).toEqual(plain)
		expect(await look('Remove')).toEqual(plain)
	})

test('a menu taller than its limit scrolls, and its rows keep their height', async ({ page }) => {
	await page.goto('/?design=vieo')
	await page.getByRole('button', { name: 'Page actions' }).click()
	const menu = page.getByRole('menu')
	const sizes = await menu.evaluate((box) => {
		box.style.setProperty('--vds-menu-max-height', '60px')
		return {
			rowHeight: Number.parseFloat(getComputedStyle(box).getPropertyValue('--row-height')),
			rows: [...box.querySelectorAll('[role=menuitem]')].map(
				(row) => row.getBoundingClientRect().height,
			),
			scrolls: box.scrollHeight > box.clientHeight,
		}
	})
	expect(sizes.rows).toEqual(sizes.rows.map(() => sizes.rowHeight))
	expect(sizes.scrolls).toBe(true)
})

for (const design of DESIGNS)
	test(`a split button's caret is at most half its main part's width, at each size, in ${design}`, async ({
		page,
	}) => {
		await page.goto(`/?design=${design}`)
		const section = page.locator("[data-component='split-button']")
		for (const split of await section.locator('.vds-split-button').all()) {
			const main = await split.locator('.vds-split-button__main').boundingBox()
			const caret = await split.locator('.vds-split-button__caret').boundingBox()
			const whole = await split.boundingBox()
			expect.soft(caret && main && caret.width / main.width).toBeLessThanOrEqual(0.5)
			expect.soft(caret?.height, 'both parts fill the outline').toBe(main?.height)
			expect
				.soft(
					whole && main && caret && whole.width - main.width - caret.width,
					'only the outline is left over',
				)
				.toBe(2)
		}
	})

test('the open split button menu passes axe, and its caret says it is open', async ({ page }) => {
	await page.goto('/?design=vieo')
	const caret = page.getByRole('button', { name: 'More page types', exact: true })
	await caret.click()
	await expect(page.getByRole('menu', { name: 'More page types' })).toBeVisible()
	await expect(caret).toHaveAttribute('aria-expanded', 'true')
	await audit(page, 'split button menu')
})

test('underline views too many for their row scroll, showing the selected one and an arrow on each side with more', async ({
	page,
}) => {
	await page.goto('/?design=vieo')
	const list = page.getByRole('tablist', { name: 'views' })
	const mine = list.getByRole('tab', { name: 'Mine' })
	await expect(mine).toHaveAttribute('aria-selected', 'true')
	const inside = async () => {
		const [shown, tab] = [await list.boundingBox(), await mine.boundingBox()]
		return Boolean(
			shown && tab && tab.x >= shown.x && tab.x + tab.width <= shown.x + shown.width,
		)
	}
	expect(await inside(), 'the selected view is scrolled into the row').toBe(true)
	const back = page.getByRole('button', { name: 'Scroll views back' })
	await expect(back).toBeVisible()
	const scrolled = await list.evaluate((box) => box.scrollLeft)
	await back.click()
	await expect.poll(() => list.evaluate((box) => box.scrollLeft)).toBeLessThan(scrolled)

	await list.evaluate((box) => box.scrollTo({ left: 0 }))
	await expect(back).toHaveCount(0)
	await expect(page.getByRole('button', { name: 'Scroll views forward' })).toBeVisible()
	await expect(list.locator('..')).toHaveAttribute('data-more-forward', '')
})

for (const [pointer, device] of [
	['fine', {}],
	['coarse', TABLET],
] as const)
	test.describe(`with a ${pointer} pointer`, () => {
		test.use(device)
		test("Vieo's pills are small controls in a strip --space-3 taller than them", async ({
			page,
		}) => {
			await page.goto('/?design=vieo')
			const strip = page.getByRole('tablist', { name: 'Open pages', exact: true })
			const sizes = await strip.evaluate((list) => ({
				strip: list.getBoundingClientRect().height,
				pill: list.querySelector('[role=tab]')?.getBoundingClientRect().height,
				control: Number.parseFloat(
					getComputedStyle(list).getPropertyValue('--control-height-sm'),
				),
			}))
			expect(sizes.control).toBe(pointer === 'coarse' ? 40 : 28)
			expect(sizes.pill).toBe(sizes.control)
			expect(sizes.strip).toBe(sizes.control + 12)
		})

		test("Vieo's text and icons are sized for the pointer", async ({ page }) => {
			await page.goto('/?design=vieo')
			const sizes = await page.evaluate(() => {
				const style = getComputedStyle(document.documentElement)
				return [
					'--font-ui',
					'--font-sm',
					'--font-xs',
					'--icon-size',
					'--icon-size-sm',
					'--icon-size-button',
					'--icon-size-button-sm',
					'--row-height',
				].map((token) => style.getPropertyValue(token).trim())
			})
			expect(sizes).toEqual(
				pointer === 'coarse'
					? ['16px', '15px', '13px', '20px', '16px', '20px', '16px', '48px']
					: ['14px', '13px', '12px', '16px', '14px', '18px', '16px', '30px'],
			)
		})

		test("pressing the open pill's close mark closes it rather than selecting it", async ({
			page,
		}) => {
			await page.goto('/?design=vieo')
			const strip = page.getByRole('tablist', { name: 'Open pages', exact: true })
			const mark = strip
				.getByRole('tab', { name: 'Presents 2025' })
				.locator('.vds-tabs__close')
			if (pointer === 'coarse') await mark.tap()
			else await mark.click()
			await expect(strip.getByRole('tab')).toHaveText([
				'Know tracker',
				'Weekly plan',
				'Food plan',
				'Recipes',
			])
		})
	})

async function audit(page: Page, state: string, skipRules: string[] = []) {
	const { violations } = await new AxeBuilder({ page })
		.withTags(WCAG)
		.disableRules(skipRules)
		.analyze()
	expect
		.soft(
			violations.flatMap((violation) =>
				violation.nodes.map(
					(node) =>
						`${state}: ${violation.id}: ${node.target.join(' ')}: ${node.any[0]?.message ?? ''}`,
				),
			),
			'axe violations',
		)
		.toEqual([])
}

/** What a menu and its active row look like, as the computed styles a reader sees. */
async function menuLook(menu: Locator, active: Locator) {
	const pick = (element: Element, names: string[]) => {
		const style = getComputedStyle(element)
		return Object.fromEntries(names.map((name) => [name, style.getPropertyValue(name)]))
	}
	return {
		menu: await menu.evaluate(pick, [
			'background-color',
			'border-top-color',
			'border-top-width',
			'border-radius',
			'box-shadow',
			'font-family',
		]),
		row: await active.evaluate(pick, [
			'background-color',
			'color',
			'font-family',
			'font-size',
			'height',
			'padding-left',
			'border-radius',
		]),
		icon: await active.locator('.vds-icon').evaluate(pick, ['color', 'width', 'height']),
	}
}

/** Types a `/` on the editor's blank last line and waits for its list. */
async function openSlashList(page: Page): Promise<Locator> {
	const editor = page.getByRole('textbox', { name: 'Note' })
	await editor.click()
	await page.keyboard.press('Control+End')
	await page.keyboard.type('/')
	const list = page.locator('.cm-tooltip-autocomplete')
	await expect(list.getByRole('option').first()).toBeVisible()
	return list
}

for (const theme of ['light', 'dark'])
	test(`a pressed primary button, menu trigger, and open pill draw the press tint over their fill, and a disabled one none, in ${theme}`, async ({
		page,
	}) => {
		await page.goto(`/?design=vieo&theme=${theme}`)
		const tintWhilePressed = async (control: Locator) => {
			await control.scrollIntoViewIfNeeded()
			const box = await control.boundingBox()
			await page.mouse.move((box?.x ?? 0) + 4, (box?.y ?? 0) + 4)
			await page.mouse.down()
			const image = await control.evaluate(
				(element) => getComputedStyle(element).backgroundImage,
			)
			await page.mouse.up()
			await page.keyboard.press('Escape')
			return image
		}
		const tabs = page.getByRole('tablist', { name: 'Open pages', exact: true })
		for (const [name, control] of [
			['Save', page.getByRole('button', { name: 'Save', exact: true }).first()],
			['Page actions', page.getByRole('button', { name: 'Page actions' })],
			['the open pill', tabs.getByRole('tab', { selected: true })],
		] as const)
			expect.soft(await tintWhilePressed(control), name).toContain('linear-gradient')
		expect(
			await tintWhilePressed(page.getByRole('button', { name: 'Disabled', exact: true })),
		).toBe('none')
	})
