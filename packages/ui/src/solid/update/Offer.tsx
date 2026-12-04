type OfferProps = {
	text: string
	whatsNew: string
	id: string
	label: string
	onPress: () => void
}

export function Offer(props: OfferProps) {
	return (
		<>
			<span>{props.text}</span>
			<a href={props.whatsNew}>What’s new</a>
			<button
				type='button'
				class='primary vieo-update-action'
				id={props.id}
				onClick={() => props.onPress()}
			>
				{props.label}
			</button>
		</>
	)
}
