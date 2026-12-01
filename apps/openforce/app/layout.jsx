import {Roboto,Roboto_Mono} from 'next/font/google'
import Shell from '@/components/Shell'
import './globals.css'
const f=Roboto({subsets:['latin'],weight:['400','500'],variable:'--f'})
const m=Roboto_Mono({subsets:['latin'],variable:'--m'})
export const metadata={title:'Openforce',description:'Open-source CRM platform'}
export default function L({children}){return <html lang="en" className={f.variable+' '+m.variable}><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded"/></head><body><Shell>{children}</Shell></body></html>}
