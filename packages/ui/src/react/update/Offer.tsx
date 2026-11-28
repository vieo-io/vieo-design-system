type OfferProps = {
	text: string
	whatsNew: string
	id: string
	label: string
	onPress: () => void
}

export function Offer({ text, whatsNew, id, label, onPress }: OfferProps) {
	return (
		<>
			<span>{text}</span>
			<a href={whatsNew}>What’s new</a>
			<button type='button' className='primary vieo-update-action' id={id} onClick={onPress}>
				{label}
			</button>
		</>
	)
}
