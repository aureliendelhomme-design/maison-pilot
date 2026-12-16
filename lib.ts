import { createClient } from '@supabase/supabase-js';
const url=import.meta.env.VITE_SUPABASE_URL as string|undefined;
const key=import.meta.env.VITE_SUPABASE_ANON_KEY as string|undefined;
export const configured=!!url&&!!key;
export const supabase=configured?createClient(url!,key!):null;
export const money=(n:number)=>new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:2}).format(Number(n||0));
export const date=(s:string)=>s?new Date(s+'T12:00:00').toLocaleDateString('fr-FR'):'—';
export const categories=['Terrain','Gros œuvre','Charpente / couverture','Menuiseries','Plomberie / chauffage','Électricité','Isolation / placo','Carrelage / sols','Peinture','Cuisine / salle de bain','Aménagement extérieur','Études et assurances','Autres'];
export const statusLabels:Record<string,string>={draft:'Brouillon',received:'Reçu',accepted:'Accepté',rejected:'Refusé',pending:'À payer',paid:'Payé',partial:'Partiellement payé',planned:'À régler',to_do:'À faire',in_progress:'En cours',done:'Terminé'};
