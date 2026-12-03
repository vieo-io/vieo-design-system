import { rovingToolbar } from '../../src/core/toolbar'

let stop = () => {}

afterEach(() => {
	stop()
	document.body.replaceChildren()
})

it('the first enabled control is the one tab stop', () => {
	toolbar('<button disabled>Off</button><button>One</button><button>Two</button>')
	expect(stops()).toEqual(['One'])
})

it('disabling the tab stop moves it to the first enabled control', async () => {
	const root = toolbar('<button>One</button><button>Two</button>')
	root.querySelector('button')?.setAttribute('disabled', '')
	await observed()
	expect(stops()).toEqual(['Two'])
})

it('removing the tab stop moves it to the first enabled control', async () => {
	const root = toolbar('<button>One</button><button>Two</button><button>Three</button>')
	const two = root.querySelectorAll('button')[1] as HTMLElement
	two.focus()
	two.remove()
	await observed()
	expect(stops()).toEqual(['One'])
})

it('a control added later is not a second tab stop', async () => {
	const root = toolbar('<button>One</button>')
	root.insertAdjacentHTML('beforeend', '<button>Two</button>')
	await observed()
	expect(stops()).toEqual(['One'])
})

it('focus on something that is not a control leaves the tab stop where it was', async () => {
	const root = toolbar('<button>One</button><span tabindex="0">Note</span><button>Two</button>')
	;(root.querySelectorAll('button')[1] as HTMLElement).focus()
	;(root.querySelector('span') as HTMLElement).focus()
	expect(stops()).toEqual(['Two'])
})

it('once stopped it leaves the keys alone', () => {
	const root = toolbar('<button>One</button><button>Two</button>')
	stop()
	const one = root.querySelector('button') as HTMLElement
	one.focus()
	one.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
	expect(document.activeElement).toBe(one)
})

/** The MutationObserver reports on a microtask. */
function observed(): Promise<void> {
	return Promise.resolve()
}

function stops(): string[] {
	return [...document.querySelectorAll<HTMLElement>('[role=toolbar] button')]
		.filter((button) => button.tabIndex === 0)
		.map((button) => button.textContent ?? '')
}

function toolbar(html: string): HTMLElement {
	document.body.innerHTML = `<div role="toolbar">${html}</div><button>After</button>`
	const root = document.querySelector<HTMLElement>('[role=toolbar]') as HTMLElement
	stop = rovingToolbar(root)
	return root
}
