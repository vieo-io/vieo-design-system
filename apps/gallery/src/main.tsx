import '@vieo-io/ui/fonts.css'
import '@vieo-io/ui/tokens.css'
import '@vieo-io/ui/designs.css'
import '@vieo-io/ui/palettes.css'
import '@vieo-io/ui/styles.css'
import './gallery.css'
import { render } from '@solidjs/web'
import { AppFrame } from './AppFrame'
import { Gallery } from './Gallery'

const root = document.getElementById('root')
if (!root) throw new Error('index.html has no #root')
const page = new URL(location.href).searchParams.get('page')
render(() => (page === 'frame' ? <AppFrame /> : <Gallery />), root)
