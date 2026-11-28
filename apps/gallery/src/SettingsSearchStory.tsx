import { For } from '@solidjs/web'
import { revealSetting, type SettingItem, searchSettings, settingAnchor } from '@vieo-io/ui/core'

const QUERY = 'text'

const SETTINGS: SettingItem[] = [
	{
		id: 'text-size',
		title: 'Text size',
		section: 'look',
		sectionTitle: 'Appearance',
		hint: 'Lists and notes',
	},
	{ id: 'text-colour', title: 'Text colour', section: 'look', sectionTitle: 'Appearance' },
	{
		id: 'spell-check',
		title: 'Spell check',
		section: 'editor',
		sectionTitle: 'Editor',
		hint: 'Underline unknown words',
	},
]

/** The search's box, holding a query, and its results, each revealing its row below as an app's would. */
export function SettingsSearchStory() {
	const reveal = (item: SettingItem) => {
		const row = document.getElementById(settingAnchor(item.id))
		if (row)
			revealSetting(row, {
				reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
			})
	}
	return (
		<div class='gallery-narrow'>
			<div class='vds-settings-search'>
				<input
					class='vds-settings-search__box'
					type='search'
					role='combobox'
					aria-label='Search settings'
					aria-expanded='true'
					aria-controls='gallery-settings-results'
					aria-activedescendant='gallery-settings-result-0'
					aria-autocomplete='list'
					placeholder='Search settings'
					value={QUERY}
				/>
				<div
					id='gallery-settings-results'
					class='vds-settings-search__results'
					role='listbox'
				>
					<For each={searchSettings(SETTINGS, QUERY)}>
						{(item, index) => (
							// biome-ignore lint/a11y/useFocusableInteractive lint/a11y/useKeyWithClickEvents: in the combobox pattern focus stays in the field, which handles the keys.
							<div
								id={`gallery-settings-result-${index()}`}
								class='vds-settings-search__result'
								role='option'
								aria-selected={index() === 0 ? 'true' : 'false'}
								onClick={() => reveal(item)}
							>
								<span class='vds-settings-search__title'>{item.title}</span>
								<span class='vds-settings-search__section'>
									{item.sectionTitle}
								</span>
							</div>
						)}
					</For>
				</div>
			</div>
			<For each={SETTINGS}>
				{(item) => (
					<div id={settingAnchor(item.id)} class='vds-setting' tabindex='-1'>
						<div class='vds-setting__text'>
							<span class='vds-setting__label'>{item.title}</span>
							<span class='vds-setting__hint'>{item.sectionTitle}</span>
						</div>
					</div>
				)}
			</For>
		</div>
	)
}
