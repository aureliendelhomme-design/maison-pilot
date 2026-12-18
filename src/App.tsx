import {useEffect,useMemo,useState} from 'react';
import {supabase,configured,money,date,categories,statusLabels} from './lib';
import {Home,FileText,Receipt,Landmark,CalendarDays,Building2,FolderOpen,LogOut,Plus,Menu,X,Upload,Trash2,CheckCircle2,AlertCircle,Wallet,ChartNoAxesCombined,HardHat} from 'lucide-react';
import {ResponsiveContainer,BarChart,Bar,XAxis,YAxis,Tooltip,CartesianGrid} from 'recharts';
import logo from './batihome-logo.png';
type Row=Record<string,any>;
const nav=[['dashboard','Tableau de bord',Home],['budget','Budget détaillé',Wallet],['quotes','Devis',FileText],['expenses','Factures & dépenses',Receipt],['loans','Prêts bancaires',Landmark],['schedule','Échéances',CalendarDays],['constructor','Constructeur',HardHat],['diy','Mes travaux',Home],['companies','Entreprises',Building2],['documents','Documents',FolderOpen]] as const;
export default function App(){
 const [session,setSession]=useState<any>(null),[loading,setLoading]=useState(true),[section,setSection]=useState('dashboard'),[rows,setRows]=useState<Record<string,Row[]>>({quotes:[],expenses:[],loans:[],companies:[],documents:[],budget_items:[],builder_contracts:[],builder_calls:[],reserved_works:[],diy_works:[]}),[household,setHousehold]=useState<any>(null),[modal,setModal]=useState(''),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[mobile,setMobile]=useState(false);
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[authMode,setAuthMode]=useState<'login'|'signup'>('login');
 const [form,setForm]=useState<Row>({});
 const [reservedWorkItems,setReservedWorkItems]=useState<Row[]>([]);
 const [reservedItemModal,setReservedItemModal]=useState(false);
 const [activeReservedWorkId,setActiveReservedWorkId]=useState<string|null>(null);
 const [reservedItemEditId,setReservedItemEditId]=useState<string|null>(null);
 const [reservedItemForm,setReservedItemForm]=useState<Row>({});
 const [activeWorkId,setActiveWorkId]=useState<string|null>(null);
 const [selectedDiyRoom,setSelectedDiyRoom]=useState<string|null>(null);
const [materialForm,setMaterialForm]=useState<Row>({});
const [materialModal,setMaterialModal]=useState(false);
const [materialEditId,setMaterialEditId]=useState<string|null>(null);
 const [editId,setEditId]=useState<string|null>(null);
 const [expandedLoan,setExpandedLoan]=useState<string|null>(null);
 const [upload,setUpload]=useState<File|null>(null);
 const [documentCategory,setDocumentCategory]=useState('Autres');
 const [editingDocument,setEditingDocument]=useState<Row|null>(null);
const [documentName,setDocumentName]=useState('');
 useEffect(()=>{if(!supabase){setLoading(false);return;}supabase.auth.getSession().then(({data})=>{setSession(data.session);setLoading(false)});const {data:{subscription}}=supabase.auth.onAuthStateChange((_e,s)=>setSession(s));return()=>subscription.unsubscribe()},[]);
 useEffect(()=>{if(session)load()},[session]);

async function load() {
  if (!supabase || !session) return;

  setBusy(true);

  try {
    // 1. Récupérer l'espace associé au compte
    const { data: member, error: memberError } = await supabase
      .from('household_members')
      .select('household_id')
      .eq('user_id', session.user.id)
      .limit(1)
      .maybeSingle();

    if (memberError) throw memberError;

    if (!member?.household_id) {
      setHousehold(null);
      setNotice("Aucun espace n'est associé à ce compte.");
      return;
    }

    // 2. Récupérer les informations de cet espace
    const { data: h, error: householdError } = await supabase
      .from('households')
      .select('*')
      .eq('id', member.household_id)
      .maybeSingle();

    if (householdError) throw householdError;

    if (!h) {
      setHousehold(null);
      setNotice("L'espace associé au compte est introuvable ou inaccessible.");
      return;
    }

    setHousehold(h);

    // 3. Charger les données de l'espace
   const tables = ['quotes','expenses','loans','companies','documents','budget_items','builder_contracts','builder_calls','reserved_works','diy_works'] as const;

    const db = supabase as any;

    const results = await Promise.all(
      tables.map((t: string) =>
        db.from(t)
          .select('*')
          .eq('household_id', h.id)
          .order('created_at', { ascending: false })
      )
    );

    const next: Record<string, Row[]> = {};

    tables.forEach((t, i) => {
      if (results[i].error) throw results[i].error;
      next[t] = results[i].data || [];
    });
// Charger les lignes détaillées des travaux réservés
const reservedWorkIds = (next.reserved_works || []).map(
  (work: Row) => work.id
);

if (reservedWorkIds.length > 0) {
  const { data: items, error: itemsError } = await db
    .from('reserved_work_items')
    .select('*')
    .in('reserved_work_id', reservedWorkIds)
    .order('created_at', { ascending: true });

  if (itemsError) throw itemsError;

  setReservedWorkItems(items || []);
} else {
  setReservedWorkItems([]);
}
   
    const workIds = (next.diy_works || []).map((work: Row) => work.id);  if (workIds.length > 0) {   const { data: materials, error: materialsError } = await db     .from('diy_materials')     .select('*')     .in('work_id', workIds)     .order('created_at', { ascending: true });    if (materialsError) throw materialsError;    next.diy_materials = materials || []; } else {   next.diy_materials = []; }  setRows(next);

  } catch (e: any) {
    setNotice(e.message || "Erreur de chargement de l'espace.");
  } finally {
    setBusy(false);
  }
}

 async function auth(e:React.FormEvent){e.preventDefault();if(!supabase)return;setBusy(true);setNotice('');try{if(authMode==='signup'){const {error}=await supabase.auth.signUp({email,password});if(error)throw error;setNotice('Compte créé. Vérifiez votre e-mail si la confirmation est activée, puis connectez-vous.');}else{const {error}=await supabase.auth.signInWithPassword({email,password});if(error)throw error;}}catch(e:any){setNotice(e.message)}finally{setBusy(false)}}
 async function createHousehold(){if(!supabase||!session)return;const name=prompt('Nom du projet','Ma maison');if(!name)return;setBusy(true);try{const {data,error}=await supabase.rpc('create_household',{household_name:name});if(error)throw error;await load();setNotice('Espace partagé créé. Vous pourrez inviter le second utilisateur depuis le menu latéral après la création de son compte.')}catch(e:any){setNotice(e.message)}finally{setBusy(false)}}
 async function inviteMember(){if(!supabase||!household)return;const memberEmail=prompt('Adresse e-mail du second utilisateur');if(!memberEmail)return;setBusy(true);try{const {error}=await supabase.rpc('add_household_member',{member_email:memberEmail.trim()});if(error)throw error;setNotice('Utilisateur ajouté à votre espace. Il peut maintenant se connecter avec son propre compte.')}catch(e:any){setNotice(e.message)}finally{setBusy(false)}}
 const totals=useMemo(()=>{const accepted=rows.quotes.filter(x=>x.status==='accepted').reduce((s,x)=>s+Number(x.total_ttc),0);const paid=rows.expenses.reduce((s,x)=>s+Number(x.amount_paid||0),0);const due=rows.expenses.reduce((s,x)=>s+Math.max(0,Number(x.total_ttc)-Number(x.amount_paid||0)),0);const initial=rows.loans.reduce((s,x)=>s+Number(x.initial_amount),0);const remaining=rows.loans.reduce((s,x)=>s+Number(x.remaining_capital),0);return {accepted,paid,due,initial,remaining,engaged:accepted+rows.expenses.reduce((s,x)=>s+Number(x.total_ttc),0)}},[rows]);
 const budget=Number(household?.budget_total||0);
 async function save(e:React.FormEvent){e.preventDefault();if(!supabase||!household)return;setBusy(true);try{const table=modal;let payload:any={...form,household_id:household.id};delete payload.id;delete payload.created_at;
  if(table==='quotes'||table==='expenses'){payload.total_ttc=Number(payload.total_ttc||0);if(table==='expenses')payload.amount_paid=Number(payload.amount_paid||0)}
  if(table==='loans'){['initial_amount','remaining_capital','annual_rate','monthly_payment','insurance_monthly','duration_months'].forEach(k=>payload[k]=Number(payload[k]||0))}
  if(table==='budget_items')payload.planned_amount=Number(payload.planned_amount||0);
  if(table==='builder_contracts'){['contract_price','deposit_paid'].forEach(k=>payload[k]=Number(payload[k]||0));}
  if(table==='builder_calls'){['milestone_rate','amount_due','amount_paid'].forEach(k=>payload[k]=Number(payload[k]||0));payload.loan_id=payload.loan_id||null;payload.document_id=payload.document_id||null;}
  if(table==='reserved_works')payload.document_id=payload.document_id||null;
  if(table==='reserved_works'){['estimated_budget','materials_cost','labor_cost','actual_amount'].forEach(k=>payload[k]=Number(payload[k]||0));}
  if(table==='diy_works'){
  payload.planned_date=payload.planned_date||null;
  payload.completed_date=payload.completed_date||null;
  payload.quote_id=payload.quote_id||null;
}                                                                                                           
  const wasEditing = Boolean(editId);
  if (wasEditing) {
    const { data, error } = await supabase
      .from(table)
      .update(payload)
      .eq('id', editId)
      .select('id')
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new Error("Aucune modification n'a été appliquée. Vérifie les droits RLS Supabase sur cette table.");
  } else {
    const { error } = await supabase.from(table).insert(payload);
    if (error) throw error;
  }

  setModal('');
  setForm({});
  setEditId(null);
  await load();
  setNotice(wasEditing ? 'Modification enregistrée avec succès.' : 'Enregistrement effectué avec succès.');
 }catch(e:any){setNotice(e.message)}finally{setBusy(false)}}
 async function remove(table:string,id:string){
  if(!supabase)return;

  const confirmed=confirm(
    'Attention : cette suppression est définitive.\n\nVoulez-vous vraiment supprimer cet élément ?'
  );

  if(!confirmed)return;

  setBusy(true);

  try{
    const {error}=await supabase.from(table).delete().eq('id',id);

    if(error)throw error;

    setNotice('Élément supprimé avec succès.');
    await load();

  }catch(e:any){
    setNotice(e.message||'Erreur lors de la suppression.');
  }finally{
    setBusy(false);
  }
}
 async function removeDocument(d: Row) {
  if (!supabase) return;

  const confirmed = confirm(
    'Attention : la suppression du document et de son PDF sera définitive.\n\nVoulez-vous continuer ?'
  );

  if (!confirmed) return;

  setBusy(true);

  try {
    const { error: storageError } = await supabase.storage
      .from('documents')
      .remove([d.storage_path]);

    if (storageError) throw storageError;

    const { error } = await supabase
      .from('documents')
      .delete()
      .eq('id', d.id);

    if (error) throw error;

    setNotice('Document et fichier PDF supprimés.');
    await load();

  } catch (e: any) {
    setNotice(e.message || 'Erreur lors de la suppression.');
  } finally {
    setBusy(false);
  }
}
 async function uploadFile(){if(!supabase||!household||!upload)return;setBusy(true);try{const path=`${household.id}/${crypto.randomUUID()}-${upload.name.replace(/[^a-zA-Z0-9._-]/g,'_')}`;const {error:upErr}=await supabase.storage.from('house-documents').upload(path,upload);if(upErr)throw upErr;const {error}=await supabase.from('documents').insert({household_id:household.id,file_name:upload.name, storage_path:path, mime_type:upload.type, size_bytes:upload.size, category:documentCategory});if(error)throw error;setUpload(null);await load();setNotice('Document ajouté.')}catch(e:any){setNotice(e.message)}finally{setBusy(false)}}
function editDocument(d: Row) {
  setEditingDocument(d);
  setDocumentName(d.file_name);
  setDocumentCategory(d.category || 'Autres');
}

async function saveDocumentChanges() {
  if (!supabase || !editingDocument) return;

  setBusy(true);

  try {
    const { error } = await supabase
      .from('documents')
      .update({
        file_name: documentName,
        category: documentCategory
      })
      .eq('id', editingDocument.id);

    if (error) throw error;

    setEditingDocument(null);
    setDocumentName('');
    setNotice('Document modifié avec succès.');
    await load();

  } catch (e: any) {
    setNotice(e.message || 'Erreur lors de la modification.');
  } finally {
    setBusy(false);
  }
}
 async function replaceDocumentFile(d: Row, file: File) {
  if (!supabase || !household) return;

  setBusy(true);

  try {
    const path = `${household.id}/${Date.now()}-${file.name}`;

    const { error: uploadError } = await supabase.storage
      .from('documents')
      .upload(path, file);

    if (uploadError) throw uploadError;

    const { error: updateError } = await supabase
      .from('documents')
      .update({
        file_name: file.name,
        storage_path: path,
        mime_type: file.type,
        size_bytes: file.size
      })
      .eq('id', d.id);

    if (updateError) {
      await supabase.storage.from('documents').remove([path]);
      throw updateError;
    }

    await supabase.storage.from('documents').remove([d.storage_path]);

    setNotice('Fichier remplacé avec succès.');
    await load();

  } catch (e: any) {
    setNotice(e.message || 'Erreur lors du remplacement du fichier.');
  } finally {
    setBusy(false);
  }
}
const documentCategories = [
  'Contrat constructeur',
  'Devis',
  'Factures',
  'Plans',
  'Notices techniques',
  'Prêts bancaires',
  'Assurances',
  'Autres'
];
 
const diyRooms = [
  'Cuisine',
  'Cellier',
  'Garage',
  'Jardin',
  'Chambre parentale',
  'Chambre enfant 1',
  'Chambre enfant 2',
  'Salle d’eau',
  'WC',
  'Salon / salle à manger'
];

 async function openDoc(doc:Row){if(!supabase)return;const {data,error}=await supabase.storage.from('house-documents').createSignedUrl(doc.storage_path,60);if(error)setNotice(error.message);else window.open(data.signedUrl,'_blank','noopener')}
 async function updateBudget(){if(!supabase||!household)return;const v=prompt('Budget global TTC (€)',String(budget||''));if(v===null)return;const {error}=await supabase.from('households').update({budget_total:Number(v)}).eq('id',household.id);if(error)setNotice(error.message);else load()}
 async function generateCcmIPlan(){if(!supabase||!household)return;if(rows.builder_calls.length){setNotice('Un échéancier existe déjà : supprimez-le ou complétez-le manuellement pour éviter les doublons.');return;}const contract=rows.builder_contracts[0];if(!contract){setNotice('Enregistrez d’abord votre contrat CCMI et son prix.');return;}if(!confirm('Créer une trame CCMI standard à partir du prix du contrat ? Les montants seront calculés automatiquement et resteront modifiables. Vérifiez que votre contrat ne relève pas du régime spécifique des éléments préfabriqués.'))return;const stages=[['Ouverture du chantier',15],['Achèvement des fondations',25],['Achèvement des murs',40],['Mise hors d’eau',60],['Achèvement des cloisons et mise hors d’air',75],['Achèvement des équipements',95],['Réception – solde',100]];let previous=0;const records=stages.map(([stage,rate])=>{const cumulativeAmount=Number(contract.contract_price)*Number(rate)/100;const previousAmount=Number(contract.contract_price)*previous/100;const amount=Math.round(Math.max(0,cumulativeAmount-previousAmount-(Number(rate)===15?Number(contract.deposit_paid||0):0))*100)/100;previous=Number(rate);return {household_id:household.id,stage,milestone_rate:Number(rate),amount_due:amount,amount_paid:0,status:'planned'};});setBusy(true);try{const {error}=await supabase.from('builder_calls').insert(records);if(error)throw error;await load();setNotice('Trame CCMI standard créée. Vérifiez chaque montant et chaque jalon avec votre contrat signé.');}catch(e:any){setNotice(e.message||'Erreur lors de la création de l’échéancier.')}finally{setBusy(false)}}
 const chart=categories.map(c=>({name:c.length>13?c.slice(0,12)+'…':c,total:rows.expenses.filter(x=>x.category===c).reduce((s,x)=>s+Number(x.total_ttc),0)})).filter(x=>x.total>0);
 const add = (t: string) => {
  setEditId(null);
  setForm({
    status: t === 'quotes' ? 'received' :
      t === 'expenses' ? 'pending' :
      t === 'builder_calls' ? 'planned' :
      t === 'reserved_works' ? 'to_do' :
      t === 'diy_works' ? 'to_do' : undefined
  });
  setModal(t);
};
 const edit = (table: string, item: Row) => {
  setForm({ ...item });
  setEditId(item.id);
  setModal(table);
};
 function addMaterial(workId: string) {
  setActiveWorkId(workId);
  setMaterialEditId(null);
  setMaterialForm({
    name: '',
    quantity: 1,
    unit: 'unité',
    unit_price: 0,
    notes: ''
  });
  setMaterialModal(true);
}

function editMaterial(material: Row) {
  setActiveWorkId(material.work_id);
  setMaterialEditId(material.id);
  setMaterialForm({ ...material });
  setMaterialModal(true);
}

async function saveMaterial(e: React.FormEvent) {
  e.preventDefault();
  if (!supabase || !activeWorkId) return;

  setBusy(true);

  try {
    const payload = {
      work_id: activeWorkId,
      name: materialForm.name,
      quantity: Number(materialForm.quantity || 0),
      unit: materialForm.unit || 'unité',
      unit_price: Number(materialForm.unit_price || 0),
      notes: materialForm.notes || null
    };

    const query = materialEditId
      ? supabase.from('diy_materials').update(payload).eq('id', materialEditId)
      : supabase.from('diy_materials').insert(payload);

    const { error } = await query;
    if (error) throw error;

    setMaterialModal(false);
    setMaterialForm({});
    setMaterialEditId(null);
    await load();
    setNotice('Matériau enregistré avec succès.');
  } catch (e: any) {
    setNotice(e.message || 'Erreur lors de l’enregistrement du matériau.');
  } finally {
    setBusy(false);
  }
}

async function removeMaterial(id: string) {
  if (!supabase) return;

  if (!confirm('Voulez-vous vraiment supprimer ce matériau ?')) return;

  setBusy(true);

  try {
    const { error } = await supabase
      .from('diy_materials')
      .delete()
      .eq('id', id);

    if (error) throw error;

    await load();
    setNotice('Matériau supprimé.');
  } catch (e: any) {
    setNotice(e.message);
  } finally {
    setBusy(false);
  }
}

function addReservedWorkItem(workId: string, type: 'material' | 'labor') {
  setActiveReservedWorkId(workId);
  setReservedItemEditId(null);
  setReservedItemForm({ item_type: type, label: '', quantity: 1, unit: type === 'labor' ? 'heure' : 'unité', unit_price: 0, notes: '' });
  setReservedItemModal(true);
}

function editReservedWorkItem(item: Row) {
  setActiveReservedWorkId(item.reserved_work_id);
  setReservedItemEditId(item.id);
  setReservedItemForm({ ...item });
  setReservedItemModal(true);
}

async function saveReservedWorkItem(e: React.FormEvent) {
  e.preventDefault();
  if (!supabase || !activeReservedWorkId) return;
  setBusy(true);
  try {
    const payload = {
      reserved_work_id: activeReservedWorkId,
      item_type: reservedItemForm.item_type,
      label: String(reservedItemForm.label || '').trim(),
      quantity: Number(reservedItemForm.quantity || 0),
      unit: reservedItemForm.unit || null,
      unit_price: Number(reservedItemForm.unit_price || 0),
      notes: reservedItemForm.notes || null
    };
    if (!payload.label) throw new Error('Renseigne le libellé de la ligne.');
    if (reservedItemEditId) {
      const { data, error } = await supabase.from('reserved_work_items').update(payload).eq('id', reservedItemEditId).select('id').maybeSingle();
      if (error) throw error;
      if (!data) throw new Error("La ligne n'a pas été modifiée. Vérifie les droits RLS Supabase.");
    } else {
      const { error } = await supabase.from('reserved_work_items').insert(payload);
      if (error) throw error;
    }
    setReservedItemModal(false);
    setReservedItemForm({});
    setReservedItemEditId(null);
    setActiveReservedWorkId(null);
    await load();
    setNotice('Ligne enregistrée avec succès.');
  } catch (e: any) {
    setNotice(e.message || "Erreur lors de l'enregistrement de la ligne.");
  } finally {
    setBusy(false);
  }
}

async function removeReservedWorkItem(id: string) {
  if (!supabase || !confirm('Supprimer cette ligne ?')) return;
  setBusy(true);
  try {
    const { error } = await supabase.from('reserved_work_items').delete().eq('id', id);
    if (error) throw error;
    await load();
    setNotice('Ligne supprimée.');
  } catch (e: any) {
    setNotice(e.message || 'Erreur lors de la suppression.');
  } finally {
    setBusy(false);
  }
}

 if(loading)return <div className="center">Chargement de Maison Pilot…</div>;
 if(!configured)return <div className="auth-wrap"><div className="auth-card"><Logo/><h1>Configuration nécessaire</h1><p>Ajoutez les clés de votre projet Supabase dans le fichier <code>.env</code>. Consultez le guide README pour créer la base de données et déployer l'application.</p></div></div>;
 if(!session)return <div className="auth-wrap"><form className="auth-card" onSubmit={auth}><Logo/><h1>{authMode==='login'?'Connexion':'Créer un compte'}</h1><p>Accédez à votre espace privé de suivi de construction.</p><label>Adresse e-mail</label><input required type="email" value={email} onChange={e=>setEmail(e.target.value)}/><label>Mot de passe</label><input required minLength={8} type="password" value={password} onChange={e=>setPassword(e.target.value)}/><button className="primary full" disabled={busy}>{busy?'Patientez…':authMode==='login'?'Se connecter':'Créer mon compte'}</button><button type="button" className="link full" onClick={()=>setAuthMode(authMode==='login'?'signup':'login')}>{authMode==='login'?'Créer le premier compte':'J’ai déjà un compte'}</button>{notice&&<p className="notice">{notice}</p>}</form></div>;
 if(!household)return <div className="auth-wrap"><div className="auth-card"><Logo/><h1>Créer votre espace Maison Pilot</h1><p>Votre compte est connecté. Créez l'espace partagé de votre maison. Le second membre pourra ensuite être invité.</p><button className="primary full" onClick={createHousehold} disabled={busy}>Créer mon espace</button><button className="link full" onClick={()=>supabase?.auth.signOut()}>Se déconnecter</button>{notice&&<p className="notice">{notice}</p>}</div></div>;
 const title=nav.find(x=>x[0]===section)?.[1]||'Maison Pilot';
 return <div className="app-shell"><aside className={mobile?'sidebar show':'sidebar'}><div className="brand"><Logo/><button className="icon-btn mobile-close" onClick={()=>setMobile(false)}><X/></button></div><div className="house-label">VOTRE PROJET</div><div className="house-name">{household.name}</div><nav>{nav.map(([id,label,Icon])=><button key={id} className={section===id?'selected':''} onClick={()=>{setSection(id);setMobile(false)}}><Icon size={18}/>{label}</button>)}</nav><div className="side-bottom"><div className="user-chip">{session.user.email}</div><button onClick={inviteMember}><Plus size={17}/> Inviter le second utilisateur</button><button onClick={()=>supabase?.auth.signOut()}><LogOut size={17}/> Déconnexion</button></div></aside>{mobile&&<div className="scrim" onClick={()=>setMobile(false)}/>}<main className="main"><header className="topbar"><button className="icon-btn mobile-menu" onClick={()=>setMobile(true)}><Menu/></button><div><h1>{title}</h1><p>Suivi financier de votre maison</p></div><div className="top-actions"><span className="online-dot"/>Espace synchronisé<button className="icon-btn" onClick={load} title="Actualiser">↻</button></div></header>
 {notice&&<div className="notice-banner" onClick={()=>setNotice('')}>{notice} <X size={14}/></div>}
 {!household&&null}
 {section==='dashboard'&&<><div className="welcome"><div><h2>Bonjour !</h2><p>Voici la situation financière de votre projet.</p></div><button className="secondary" onClick={updateBudget}>Modifier le budget</button></div><div className="stats"><Stat label="Budget prévisionnel" value={budget?money(budget):'À définir'} icon={<Wallet/>}/><Stat label="Devis acceptés" value={money(totals.accepted)} icon={<FileText/>}/><Stat label="Dépenses réglées" value={money(totals.paid)} icon={<Receipt/>}/><Stat label="Capital restant dû" value={money(totals.remaining)} icon={<Landmark/>}/><Stat label="Appels constructeur à payer" value={money(rows.builder_calls.reduce((s,x)=>s+Math.max(0,Number(x.amount_due||0)-Number(x.amount_paid||0)),0))}/><Stat label="Budget travaux réservés" value={money(rows.reserved_works.reduce((s,x)=>s+Number(x.estimated_budget||0),0))}/></div><div className="two-col"><div className="panel"><div className="panel-head"><div><h3>Budget de construction</h3><p>Montants TTC engagés et réglés</p></div></div>{budget>0?<><div className="budget-line"><span>Payé : {money(totals.paid)}</span><b>{Math.min(100,totals.paid/budget*100).toFixed(1)} %</b></div><div className="progress"><span style={{width:`${Math.min(100,totals.paid/budget*100)}%`}}/></div><div className="legend"><span>Engagé (devis acceptés + factures)</span><b>{money(totals.engaged)}</b></div><div className="legend"><span>Budget non engagé (indicatif)</span><b>{money(budget-totals.engaged)}</b></div></>:<div className="empty">Définissez votre budget global pour afficher la progression.</div>}</div><div className="panel"><div className="panel-head"><div><h3>Dépenses par corps de métier</h3><p>Montants des factures enregistrées</p></div><ChartNoAxesCombined/></div>{chart.length?<ResponsiveContainer width="100%" height={220}><BarChart data={chart} margin={{top:8,right:8,left:0,bottom:40}}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="name" angle={-30} textAnchor="end" interval={0} fontSize={10}/><YAxis fontSize={10}/><Tooltip formatter={(v:any)=>money(Number(v))}/><Bar dataKey="total" fill="#477da5" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer>:<div className="empty">Les dépenses apparaîtront ici.</div>}</div></div><div className="panel"><div className="panel-head"><div><h3>Dernières opérations</h3><p>Vos dernières factures et devis</p></div></div><Recent rows={rows}/></div></>}
 {section==='budget'&&<><PageHead title="Budget détaillé" desc="Définissez une enveloppe prévisionnelle par corps de métier et comparez-la aux factures réelles." onAdd={()=>add('budget_items')}/><div className="stats compact"><Stat label="Budget global" value={budget?money(budget):'À définir'}/><Stat label="Budget ventilé" value={money(rows.budget_items.reduce((s,x)=>s+Number(x.planned_amount||0),0))}/><Stat label="Factures enregistrées" value={money(rows.expenses.reduce((s,x)=>s+Number(x.total_ttc||0),0))}/><Stat label="Reste global" value={money(budget-rows.expenses.reduce((s,x)=>s+Number(x.total_ttc||0),0))}/></div><div className="panel"><div className="panel-head"><div><h3>Prévisionnel par corps de métier</h3><p>Le réel est calculé à partir des factures enregistrées.</p></div></div><DataTable rows={rows.budget_items.map((b:Row)=>({...b,actual_amount:rows.expenses.filter((e:Row)=>e.category===b.category).reduce((sum:number,e:Row)=>sum+Number(e.total_ttc||0),0),variance:Number(b.planned_amount||0)-rows.expenses.filter((e:Row)=>e.category===b.category).reduce((sum:number,e:Row)=>sum+Number(e.total_ttc||0),0)}))} cols={[['Poste','category'],['Détail','label'],['Prévisionnel','planned_amount','money'],['Réel facturé','actual_amount','money'],['Écart','variance','money']]} onDelete={(id:string)=>remove('budget_items',id)}
onEdit={edit}
table="budget_items"/></div></>}
 {section==='quotes'&&<><PageHead title="Devis" desc="Centralisez les propositions et suivez leur validation." onAdd={()=>add('quotes')}/><DataTable rows={rows.quotes} cols={[['Référence','reference'],['Entreprise','company_name'],['Poste','category'],['Date','quote_date'],['Montant TTC','total_ttc','money'],['Statut','status','status']]} onDelete={(id:string)=>remove('quotes',id)}
onEdit={edit}
table="quotes"/></>}
 {section==='expenses'&&<><PageHead title="Factures et dépenses" desc="Suivez les montants facturés, les acomptes et les règlements." onAdd={()=>add('expenses')}/><div className="stats compact"><Stat label="Montant facturé" value={money(rows.expenses.reduce((s,x)=>s+Number(x.total_ttc),0))}/><Stat label="Déjà réglé" value={money(totals.paid)}/><Stat label="Reste à payer" value={money(totals.due)}/></div><DataTable rows={rows.expenses} cols={[['Facture','reference'],['Entreprise','company_name'],['Poste','category'],['Échéance','due_date'],['TTC','total_ttc','money'],['Payé','amount_paid','money'],['Statut','status','status']]} onDelete={(id:string)=>remove('expenses',id)}
onEdit={edit}
table="expenses"/></>}
 {section==='loans'&&<><PageHead title="Prêts bancaires" desc="Suivez chaque financement, son taux, ses mensualités et son capital restant." onAdd={()=>add('loans')}/><div className="stats compact"><Stat label="Capital initial" value={money(totals.initial)}/><Stat label="Capital restant dû" value={money(totals.remaining)}/><Stat label="Mensualités + assurances" value={money(rows.loans.reduce((s,x)=>s+Number(x.monthly_payment)+Number(x.insurance_monthly),0))}/></div><div className="loan-list">{rows.loans.map(l=><div className="panel loan" key={l.id}><div className="loan-title"><div><h3>{l.name}</h3><p>{l.loan_type} · Taux nominal {l.annual_rate}%</p></div><button className="secondary" onClick={()=>edit('loans',l)}>
  Modifier
</button><button className="danger-icon" onClick={()=>remove('loans',l.id)}><Trash2 size={16}/></button></div><div className="loan-grid"><div><small>Montant initial</small><b>{money(l.initial_amount)}</b></div><div><small>Capital restant dû</small><b>{money(l.remaining_capital)}</b></div><div><small>Mensualité hors assurance</small><b>{money(l.monthly_payment||estimatedLoanPayment(l))}</b></div><div><small>Assurance mensuelle</small><b>{money(l.insurance_monthly)}</b></div></div><p className="muted small">Durée : {l.duration_months} mois · Début : {date(l.start_date)} · Fin estimée : {date(l.end_date)}</p><button className="secondary" onClick={()=>setExpandedLoan(expandedLoan===l.id?null:l.id)}>{expandedLoan===l.id?'Masquer':'Afficher'} l’échéancier prévisionnel</button>{expandedLoan===l.id&&<div className="table-wrap schedule-table"><table><thead><tr><th>Mois</th><th>Échéance</th><th>Intérêts</th><th>Capital remboursé</th><th>Assurance</th><th>Capital restant</th></tr></thead><tbody>{buildLoanSchedule(l).map((r:Row)=> <tr key={r.month}><td>{r.month}</td><td>{date(r.date)}</td><td>{money(r.interest)}</td><td>{money(r.principal)}</td><td>{money(r.insurance)}</td><td>{money(r.balance)}</td></tr>)}</tbody></table><p className="muted small">Simulation indicative sur les 12 prochaines échéances, calculée à partir des paramètres saisis. Le tableau contractuel de la banque reste la référence.</p></div>}</div>)}{!rows.loans.length&&<div className="panel empty">Ajoutez vos prêts pour suivre les capitaux et échéances.</div>}</div></>}
 {section==='schedule'&&<><div className="panel"><h3>Échéances des prêts</h3><p className="muted">Dates de prélèvement configurées dans chaque fiche de prêt.</p>{rows.loans.map(l=><div className="list-row" key={l.id}><div><b>{l.name}</b><small>Prochaine échéance : {date(l.next_payment_date)}</small></div><b>{money(Number(l.monthly_payment)+Number(l.insurance_monthly))}</b></div>)}{!rows.loans.length&&<div className="empty">Aucun prêt enregistré.</div>}</div><div className="panel"><h3>Factures à régler</h3>{rows.expenses.filter(x=>Number(x.total_ttc)>Number(x.amount_paid)).map(x=><div className="list-row" key={x.id}><div><b>{x.company_name||x.description}</b><small>Échéance : {date(x.due_date)}</small></div><b>{money(Number(x.total_ttc)-Number(x.amount_paid))}</b></div>)}{!rows.expenses.some(x=>Number(x.total_ttc)>Number(x.amount_paid))&&<div className="empty">Aucune facture en attente.</div>}</div></>}
 {section==='constructor'&&<><div className="page-head"><div><h2>Suivi constructeur – CCMI</h2><p>Contrat, appels de fonds et travaux réservés à votre charge.</p></div><button className="primary" onClick={()=>add('builder_contracts')}><Plus size={16}/> Contrat CCMI</button></div><div className="stats compact"><Stat label="Prix du contrat" value={money(rows.builder_contracts.reduce((s,x)=>s+Number(x.contract_price||0),0))}/><Stat label="Appels restant à payer" value={money(rows.builder_calls.reduce((s,x)=>s+Math.max(0,Number(x.amount_due||0)-Number(x.amount_paid||0)),0))}/><Stat label="Déjà versé au constructeur" value={money(rows.builder_contracts.reduce((s,x)=>s+Number(x.deposit_paid||0),0)+rows.builder_calls.reduce((s,x)=>s+Number(x.amount_paid||0),0))}/><Stat label="Budget travaux réservés" value={money(rows.reserved_works.reduce((s,x)=>s+Number(x.estimated_budget||0),0))}/></div><div className="panel"><div className="panel-head"><div><h3>Contrat de construction</h3><p>Prix convenu, constructeur et dates contractuelles.</p></div></div>{rows.builder_contracts.map(c=><div className="list-row" key={c.id}><div><b>{c.builder_name||'Constructeur'}</b><small>Contrat {c.contract_reference||'—'} · Signature : {date(c.contract_date)} · Livraison prévue : {date(c.expected_delivery_date)}</small><small>{c.notes||''}</small></div><b>{money(c.contract_price)}</b><button className="secondary" onClick={()=>edit('builder_contracts',c)}>
  Modifier
</button><button className="danger-icon" onClick={()=>remove('builder_contracts',c.id)}><Trash2 size={15}/></button></div>)}{!rows.builder_contracts.length&&<div className="empty">Ajoutez les informations de votre contrat CCMI.</div>}</div><div className="panel"><div className="panel-head"><div><h3>Échéancier des appels de fonds</h3><p>Jalons CCMI indicatifs et modifiables selon votre contrat. Les pourcentages légaux sont des plafonds cumulés : vérifiez chaque appel avec votre contrat et l'avancement certifié.</p></div><div className="row-actions">{!rows.builder_calls.length&&<button className="secondary" onClick={generateCcmIPlan} disabled={busy||!rows.builder_contracts.length}>Générer la trame CCMI standard</button>}<button className="primary" onClick={()=>add('builder_calls')}><Plus size={15}/> Ajouter un appel</button></div></div><div className="table-wrap"><table><thead><tr><th>Étape</th><th>% cumulé</th><th>Montant demandé</th><th>Déjà payé</th><th>Reste</th><th>Échéance</th><th>Statut</th><th></th></tr></thead><tbody>{rows.builder_calls.map(c=><tr key={c.id}><td>{c.stage}</td><td>{Number(c.milestone_rate||0)} %</td><td>{money(c.amount_due)}</td><td>{money(c.amount_paid)}</td><td>{money(Math.max(0,Number(c.amount_due)-Number(c.amount_paid)))}</td><td>{date(c.due_date)}</td><td><span className="status">{c.status==='paid'?'Payé':c.status==='partial'?'Partiel':'À régler'}</span></td><td><button className="secondary" onClick={()=>edit('builder_calls',c)}>
  Modifier
</button><button className="danger-icon" onClick={()=>remove('builder_calls',c.id)}><Trash2 size={15}/></button></td></tr>)}</tbody></table>{!rows.builder_calls.length&&<div className="empty">Aucun appel de fonds enregistré. Vous pourrez saisir les étapes de votre échéancier ou les créer selon le contrat.</div>}</div></div><div className="panel">
  <div className="panel-head">
    <div><h3>Travaux réservés – réalisés par vos soins</h3><p>Suivi des travaux, pièce par pièce, avec le détail des matériaux et de la main-d'œuvre.</p></div>
    <button type="button" className="primary" onClick={()=>add('reserved_works')}><Plus size={15}/> Ajouter un travail</button>
  </div>
  {[...diyRooms,'À classer'].map((room:string)=>{
    const roomWorks = rows.reserved_works.filter((w:Row)=>room==='À classer'?!w.room:w.room===room);
    if (!roomWorks.length) return null;
    const roomTotal = roomWorks.reduce((sum:number,w:Row)=>{
      const items = reservedWorkItems.filter((i:Row)=>i.reserved_work_id===w.id);
      return sum + items.reduce((v:number,i:Row)=>v+Number(i.quantity||0)*Number(i.unit_price||0),0)
        + Number(w.materials_cost||0) + Number(w.labor_cost||0) + Number(w.actual_amount||0);
    },0);
    return <section className="reserved-room-card" key={room}>
      <div className="reserved-room-header"><h3>{room}</h3><strong>{money(roomTotal)}</strong></div>
      {roomWorks.map((work:Row)=>{
        const items = reservedWorkItems.filter((i:Row)=>i.reserved_work_id===work.id);
        const materials = items.filter((i:Row)=>i.item_type==='material');
        const labor = items.filter((i:Row)=>i.item_type==='labor');
        const materialTotal = materials.reduce((sum:number,i:Row)=>sum+Number(i.quantity||0)*Number(i.unit_price||0),0) + Number(work.materials_cost||0);
        const laborTotal = labor.reduce((sum:number,i:Row)=>sum+Number(i.quantity||0)*Number(i.unit_price||0),0) + Number(work.labor_cost||0);
        const total = materialTotal + laborTotal + Number(work.actual_amount||0);
        return <article className="reserved-work-card" key={work.id}>
          <div className="reserved-work-header"><div><h4>{work.label}</h4><p>{work.description||'Aucune description'} · {work.status==='done'?'Terminé':work.status==='in_progress'?'En cours':'À faire'}</p></div><strong>{money(total)}</strong></div>
          {items.map((item:Row)=><div className="reserved-item-line" key={item.id}>
            <div><b>{item.label}</b><small>{item.item_type==='labor'?'Main-d’œuvre':'Matériau'} · {item.quantity} {item.unit||''} × {money(item.unit_price||0)}{item.notes?` · ${item.notes}`:''}</small></div>
            <strong>{money(Number(item.quantity||0)*Number(item.unit_price||0))}</strong>
            <div className="row-actions"><button type="button" className="secondary" onClick={()=>editReservedWorkItem(item)}>Modifier</button><button type="button" className="danger-icon" onClick={()=>removeReservedWorkItem(item.id)}><Trash2 size={14}/></button></div>
          </div>)}
          <div className="reserved-work-summary"><span>Matériaux : {money(materialTotal)}</span><span>Main-d’œuvre : {money(laborTotal)}</span><span>Autres dépenses : {money(work.actual_amount||0)}</span></div>
          <div className="row-actions" style={{marginTop:12,flexWrap:'wrap'}}>
            <button type="button" className="secondary" onClick={()=>addReservedWorkItem(work.id,'material')}><Plus size={14}/> Matériau</button>
            <button type="button" className="secondary" onClick={()=>addReservedWorkItem(work.id,'labor')}><Plus size={14}/> Main-d’œuvre</button>
            <button type="button" className="secondary" onClick={()=>edit('reserved_works',work)}>Modifier le travail</button>
            <button type="button" className="danger-icon" onClick={()=>remove('reserved_works',work.id)}><Trash2 size={14}/> Supprimer</button>
          </div>
        </article>;
      })}
    </section>;
  })}
  {rows.reserved_works.length===0&&<div className="empty">Aucun travail réservé. Ajoutez un travail pour commencer.</div>}
</div></>}
 



{section==='diy'&&(()=>{
  
const roomImages:Record<string,string>={
  'Cuisine':'/images/cuisine.jpg',
  'Cellier':'/images/cellier.jpg',
  'Garage':'/images/garage.jpg',
  'Jardin':'/images/jardin.jpg',
  'Extérieur':'/images/jardin.jpg',
  'Chambre parentale':'/images/chambre-parentale.jpg',
  'Chambre enfant 1':'/images/chambre-enfant-1.jpg',
  'Chambre enfant 2':'/images/chambre-enfant-2.jpg',
  'Chambre 1':'/images/chambre-parentale.jpg',
  'Chambre 2':'/images/chambre-enfant-1.jpg',
  'Chambre 3':'/images/chambre-enfant-2.jpg',
  'Salle d’eau':'/images/salle-eau.jpg',
  'Salle de bain':'/images/salle-eau.jpg',
  'WC':'/images/wc.jpg',
  'Salon / salle à manger':'/images/salon-salle-a-manger.jpg',
  'Salon / séjour':'/images/salon-salle-a-manger.jpg'
};

  const allWorks=rows.diy_works||[];
  const rooms=diyRooms;
  const selectedWorks=allWorks.filter((w:Row)=>w.room===selectedDiyRoom);

  return (
    <div>
      <div className="section-header">
        <div>
          <h2>Mes travaux</h2>
          <p>Organise et suis les travaux de ta maison, pièce par pièce.</p>
        </div>
        <button className="primary" onClick={()=>add('diy_works')}>
          <Plus size={16}/> Ajouter un travail
        </button>
      </div>

      {!selectedDiyRoom ? (
        <>
          <div style={{
            display:'grid',
            gridTemplateColumns:'repeat(auto-fit,minmax(145px,1fr))',
            gap:'14px',
            marginBottom:'24px'
          }}>
            {[
              {label:'Travaux prévus',value:allWorks.length},
              {label:'En cours',value:allWorks.filter((w:Row)=>w.status==='in_progress').length},
              {label:'Terminés',value:allWorks.filter((w:Row)=>w.status==='done').length}
            ].map(item=>(
              <div className="card" key={item.label} style={{margin:0}}>
                <p style={{margin:0,color:'#879786',fontSize:'13px'}}>{item.label}</p>
                <h2 style={{fontSize:'28px',margin:'8px 0 0'}}>{item.value}</h2>
              </div>
            ))}
          </div>

          <h3 style={{marginBottom:'16px'}}>Les pièces de ma maison</h3>

          <div style={{
            display:'grid',
            gridTemplateColumns:'repeat(auto-fit,minmax(230px,1fr))',
            gap:'18px'
          }}>
            {rooms.map((room:string)=>{
              const works=allWorks.filter((w:Row)=>w.room===room);
              const completed=works.filter((w:Row)=>w.status==='done').length;
              const progress=works.length?Math.round(completed/works.length*100):0;
              const total=works.reduce((sum:number,w:Row)=>{
                const materials=(rows.diy_materials||[]).filter((m:Row)=>m.work_id===w.id);
                return sum+materials.reduce((s:number,m:Row)=>s+Number(m.quantity||0)*Number(m.unit_price||0),0);
              },0);

              return (
                <div
                  key={room}
                  onClick={()=>setSelectedDiyRoom(room)}
                  style={{
                    background:'white',
                    borderRadius:'16px',
                    overflow:'hidden',
                    boxShadow:'0 3px 14px rgba(0,0,0,0.07)',
                    cursor:'pointer',
                    border:'1px solid #e9e8df'
                  }}
                >
                  <div style={{position:'relative',height:'155px'}}>
                    <img
                      src={roomImages[room]||roomImages['Salon / salle à manger']}
                      alt={room}
                      style={{width:'100%',height:'100%',objectFit:'cover',display:'block'}}
                    />
                    <div style={{
                      position:'absolute',
                      inset:0,
                      background:'linear-gradient(transparent,rgba(0,0,0,0.65))'
                    }}/>
                    <h3 style={{
                      position:'absolute',
                      bottom:'12px',
                      left:'15px',
                      margin:0,
                      color:'white',
                      fontSize:'20px'
                    }}>{room}</h3>
                  </div>

                  <div style={{padding:'14px'}}>
                    <div style={{
                      display:'flex',
                      justifyContent:'space-between',
                      fontSize:'13px',
                      marginBottom:'9px'
                    }}>
                      <span>{works.length} travail{works.length>1?'s':''}</span>
                      <strong style={{color:'#52665a'}}>{progress}% terminé</strong>
                    </div>
                    <div style={{
                      height:'7px',
                      background:'#e9e8df',
                      borderRadius:'10px',
                      overflow:'hidden'
                    }}>
                      <div style={{
                        width:`${progress}%`,
                        height:'100%',
                        background:'#879786'
                      }}/>
                    </div>
                    <div style={{
                      display:'flex',
                      justifyContent:'space-between',
                      alignItems:'center',
                      marginTop:'13px'
                    }}>
                      <span style={{fontSize:'12px',color:'#879786'}}>Coût matériaux</span>
                      <strong style={{color:'#52665a'}}>{money(total)}</strong>
                    </div>
                    <p style={{
                      margin:'13px 0 0',
                      color:'#52665a',
                      fontSize:'13px',
                      fontWeight:600
                    }}>Voir les travaux →</p>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <>
          <div style={{marginBottom:'20px'}}>
            <button className="secondary" onClick={()=>setSelectedDiyRoom(null)}>
              ← Retour aux pièces
            </button>
          </div>

          <div style={{
            position:'relative',
            height:'180px',
            borderRadius:'16px',
            overflow:'hidden',
            marginBottom:'22px'
          }}>
            <img
              src={roomImages[selectedDiyRoom]||roomImages['Salon / salle à manger']}
              alt={selectedDiyRoom}
              style={{width:'100%',height:'100%',objectFit:'cover'}}
            />
            <div style={{
              position:'absolute',
              inset:0,
              background:'linear-gradient(transparent,rgba(0,0,0,0.65))'
            }}/>
            <h2 style={{
              position:'absolute',
              bottom:'15px',
              left:'20px',
              color:'white',
              margin:0
            }}>{selectedDiyRoom}</h2>
          </div>

          <div className="section-header">
            <div>
              <h3>Travaux de cette pièce</h3>
              <p>{selectedWorks.length} travail{selectedWorks.length>1?'s':''} enregistré{selectedWorks.length>1?'s':''}</p>
            </div>
            <button className="primary" onClick={()=>add('diy_works')}>
              <Plus size={16}/> Ajouter un travail
            </button>
          </div>

          <div className="cards-grid">
            {selectedWorks.map((work:Row)=>{
              const materials=(rows.diy_materials||[]).filter((m:Row)=>m.work_id===work.id);
              const total=materials.reduce(
                (sum:number,m:Row)=>sum+Number(m.quantity||0)*Number(m.unit_price||0),0
              );

              return (
                <div className="card" key={work.id} style={{
                  borderTop:'4px solid #879786',
                  display:'flex',
                  flexDirection:'column'
                }}>
                  <div style={{
                    display:'flex',
                    justifyContent:'space-between',
                    gap:'8px',
                    alignItems:'flex-start'
                  }}>
                    <h3 style={{marginTop:0}}>{work.title}</h3>
                    <span className="status">{statusLabels[work.status]||work.status}</span>
                  </div>

                  {work.description&&<p>{work.description}</p>}

                  <div style={{
                    background:'#f8f7f2',
                    borderRadius:'10px',
                    padding:'12px',
                    margin:'10px 0'
                  }}>
                    <p style={{margin:'0 0 5px',fontSize:'12px',color:'#879786'}}>COÛT DES MATÉRIAUX</p>
                    <strong style={{fontSize:'20px',color:'#52665a'}}>{money(total)}</strong>
                    <p style={{margin:'5px 0 0',fontSize:'12px',color:'#879786'}}>
                      {materials.length} matériau{materials.length>1?'x':''}
                    </p>
                  </div>

                  {materials.length>0&&<>
                    <h4>Matériaux</h4>
                    {materials.map((material:Row)=>(
                      <div key={material.id} style={{padding:'9px 0',borderBottom:'1px solid #e9e8df'}}>
                        <div style={{display:'flex',justifyContent:'space-between',gap:'8px'}}>
                          <strong>{material.name}</strong>
                          <strong>{money(Number(material.quantity||0)*Number(material.unit_price||0))}</strong>
                        </div>
                        <p style={{fontSize:'12px',margin:'4px 0'}}>
                          {material.quantity} {material.unit} × {money(Number(material.unit_price||0))}
                        </p>
                        <div style={{display:'flex',gap:'8px',marginTop:'6px'}}>
                          <button className="secondary" onClick={()=>editMaterial(material)}>Modifier</button>
                          <button className="danger-icon" onClick={()=>removeMaterial(material.id)}>
                            <Trash2 size={15}/>
                          </button>
                        </div>
                      </div>
                    ))}
                  </>}

                  <div style={{
                    display:'flex',
                    gap:'10px',
                    marginTop:'auto',
                    paddingTop:'16px',
                    alignItems:'stretch'
                  }}>
                    <button className="primary" onClick={()=>addMaterial(work.id)} style={{flex:1}}>
                      <Plus size={16}/> Ajouter un matériau
                    </button>
                    <button className="secondary" onClick={()=>edit('diy_works',work)} style={{flex:1}}>
                      Modifier le travail
                    </button>
                  </div>

                  <div style={{marginTop:'10px'}}>
                    <button className="danger-icon" onClick={()=>remove('diy_works',work.id)}>
                      <Trash2 size={15}/> Supprimer le travail
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {selectedWorks.length===0&&
            <div className="card" style={{textAlign:'center',padding:'30px'}}>
              <h3>Aucun travail dans cette pièce</h3>
              <p>Tu peux ajouter ton premier travail ici.</p>
              <button className="primary" onClick={()=>add('diy_works')}>
                <Plus size={16}/> Ajouter un travail
              </button>
            </div>
          }
        </>
      )}
    </div>
  );
})()}

  
 {section==='companies'&&<><div className="panel"><h3>Annuaire des entreprises</h3><p className="muted">Les entreprises sont ajoutées à partir des devis et factures.</p><DataTable rows={rows.companies} cols={[['Entreprise','name'],['Contact','contact_name'],['Téléphone','phone'],['E-mail','email'],['Poste','category']]} onDelete={(id:string)=>remove('companies',id)}/></div></>}
 {section==='documents'&&<><div className="panel"><div className="panel-head"><div><h3>Documents du projet</h3><p>PDF, devis, factures et contrats — espace privé partagé.</p></div><label className="upload-btn"><Upload size={16}/> Importer un fichier<input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={e=>setUpload(e.target.files?.[0]||null)} hidden/></label></div>{upload&&<div className="upload-confirm">   <span>{upload.name}</span>   <select     value={documentCategory}     onChange={e=>setDocumentCategory(e.target.value)}   >     {documentCategories.map(c=><option key={c} value={c}>{c}</option>)}   </select>   <button className="primary" onClick={uploadFile} disabled={busy}>Envoyer</button> </div>}<div className="document-list">{rows.documents.map(d=><div className="list-row" key={d.id}><div><b>{d.file_name}</b><small>{d.category||'Autres'} · {(Number(d.size_bytes)/1024).toFixed(0)} Ko · {date(d.created_at?.slice(0,10))}</small></div><div className="row-actions"><button className="secondary" onClick={()=>openDoc(d)}>Ouvrir</button> <button className="secondary" onClick={()=>editDocument(d)}>Modifier</button><label className="secondary">
  Remplacer le PDF
  <input
    type="file"
    accept="application/pdf"
    style={{display:'none'}}
    disabled={busy}
    onChange={e=>{
      const file=e.target.files?.[0];
      if(file) replaceDocumentFile(d,file);
      e.target.value='';
    }}
  />
</label><button className="danger-icon" onClick={()=>removeDocument(d)}><Trash2 size={16}/></button></div></div>)}{!rows.documents.length&&<div className="empty">Aucun document importé.</div>}</div></div></>}
 <footer>Maison Pilot · Vos données sont hébergées dans votre espace privé Supabase.</footer></main>
 {modal&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setModal('')}}><form className="modal" onSubmit={save}><div className="modal-head"><h2>{editId ? 'Modifier ' : 'Nouveau '}{modal==='quotes'?'devis':modal==='expenses'?'facture / dépense':modal==='budget_items'?'poste budgétaire':modal==='builder_contracts'?'contrat CCMI':modal==='builder_calls'?'appel de fonds':modal==='reserved_works'?'travail réservé':modal==='diy_works'?'travail personnel':'prêt'}</h2><button type="button" className="icon-btn" onClick={()=>setModal('')}><X/></button></div>

{modal==='diy_works'&&<>
  <Field label="Nom du travail" name="title" form={form} set={setForm} required/>
  <Field label="Description" name="description" form={form} set={setForm}/>
  <SelectField label="Pièce concernée" name="room" options={diyRooms} form={form} set={setForm}/>
  <SelectField
    label="Statut"
    name="status"
    options={['to_do','in_progress','done']}
    labels={{to_do:'À faire',in_progress:'En cours',done:'Terminé'}}
    form={form}
    set={setForm}
  />
  <Field label="Date prévue" name="planned_date" type="date" form={form} set={setForm}/>
  <Field label="Date de réalisation" name="completed_date" type="date" form={form} set={setForm}/>
  <SelectField
    label="Devis associé"
    name="quote_id"
    options={['',...(rows.quotes||[]).map((q:Row)=>q.id)]}
    labels={{
      '':'Aucun devis associé',
      ...Object.fromEntries((rows.quotes||[]).map((q:Row)=>[
        q.id,
        `${q.company_name||q.reference||'Devis'} — ${money(Number(q.total_ttc||0))}`
      ]))
    }}
    form={form}
    set={setForm}
  />
</>}

  {modal==='quotes'&&<><Field label="Entreprise" name="company_name" form={form} set={setForm} required/><Field label="Intitulé / référence" name="reference" form={form} set={setForm}/><SelectField label="Corps de métier" name="category" options={categories} form={form} set={setForm}/><Field label="Date du devis" name="quote_date" type="date" form={form} set={setForm}/><Field label="Montant TTC (€)" name="total_ttc" type="number" form={form} set={setForm} required/><SelectField label="Statut" name="status" options={['received','accepted','rejected']} labels={statusLabels} form={form} set={setForm}/></>}{modal==='expenses'&&<><Field label="Entreprise" name="company_name" form={form} set={setForm}/><Field label="Libellé / référence facture" name="reference" form={form} set={setForm} required/><SelectField label="Corps de métier" name="category" options={categories} form={form} set={setForm}/><Field label="Date de facture" name="invoice_date" type="date" form={form} set={setForm}/><Field label="Date d'échéance" name="due_date" type="date" form={form} set={setForm}/><Field label="Montant TTC (€)" name="total_ttc" type="number" form={form} set={setForm} required/><Field label="Montant déjà payé (€)" name="amount_paid" type="number" form={form} set={setForm}/><SelectField label="Statut" name="status" options={['pending','partial','paid']} labels={statusLabels} form={form} set={setForm}/></>}{modal==='budget_items'&&<><SelectField label="Corps de métier" name="category" options={categories} form={form} set={setForm}/><Field label="Détail du poste" name="label" form={form} set={setForm} required/><Field label="Budget prévisionnel TTC (€)" name="planned_amount" type="number" form={form} set={setForm} required/><Field label="Notes" name="notes" form={form} set={setForm}/></>}{modal==='loans'&&<><Field label="Nom du prêt" name="name" form={form} set={setForm} required/><SelectField label="Type de prêt" name="loan_type" options={['Prêt immobilier','Prêt terrain','Prêt à taux zéro','Prêt travaux','Autre']} form={form} set={setForm}/><Field label="Montant initial (€)" name="initial_amount" type="number" form={form} set={setForm} required/><Field label="Capital restant dû (€)" name="remaining_capital" type="number" form={form} set={setForm} required/><Field label="Taux nominal annuel (%)" name="annual_rate" type="number" form={form} set={setForm}/><Field label="Durée (mois)" name="duration_months" type="number" form={form} set={setForm}/><Field label="Mensualité hors assurance (€)" name="monthly_payment" type="number" form={form} set={setForm}/><Field label="Assurance mensuelle (€)" name="insurance_monthly" type="number" form={form} set={setForm}/><Field label="Date de début" name="start_date" type="date" form={form} set={setForm}/><Field label="Fin estimée" name="end_date" type="date" form={form} set={setForm}/><Field label="Prochaine échéance" name="next_payment_date" type="date" form={form} set={setForm}/></>}{modal==='builder_contracts'&&<><Field label="Nom du constructeur" name="builder_name" form={form} set={setForm} required/><Field label="Référence du contrat CCMI" name="contract_reference" form={form} set={setForm}/><Field label="Prix total du contrat TTC (€)" name="contract_price" type="number" form={form} set={setForm} required/><Field label="Dépôt de garantie déjà versé (€)" name="deposit_paid" type="number" form={form} set={setForm}/><Field label="Date de signature" name="contract_date" type="date" form={form} set={setForm}/><Field label="Date prévisionnelle de livraison" name="expected_delivery_date" type="date" form={form} set={setForm}/><Field label="Notes / avenants" name="notes" form={form} set={setForm}/></>}{modal==='builder_calls'&&<><SelectField label="Étape du chantier" name="stage" options={['Ouverture du chantier','Achèvement des fondations','Achèvement des murs','Mise hors d’eau','Achèvement des cloisons et mise hors d’air','Achèvement des équipements','Réception des travaux','Autre']} form={form} set={setForm}/><Field label="Pourcentage cumulé indiqué au contrat (%)" name="milestone_rate" type="number" form={form} set={setForm}/><Field label="Montant de l'appel TTC (€)" name="amount_due" type="number" form={form} set={setForm} required/><Field label="Montant déjà réglé (€)" name="amount_paid" type="number" form={form} set={setForm}/><Field label="Date d'exigibilité" name="due_date" type="date" form={form} set={setForm}/><SelectField label="Prêt associé (déblocage)" name="loan_id" options={["",...rows.loans.map((l:Row)=>l.id)]} labels={{"":"Aucun prêt associé",...Object.fromEntries(rows.loans.map((l:Row)=>[l.id,l.name]))}} form={form} set={setForm}/><SelectField label="Statut" name="status" options={['planned','partial','paid']} labels={{planned:'À régler',partial:'Partiellement payé',paid:'Payé'}} form={form} set={setForm}/><SelectField label="Justificatif associé" name="document_id" options={["",...rows.documents.map((d:Row)=>d.id)]} labels={{"":"Aucun document associé",...Object.fromEntries(rows.documents.map((d:Row)=>[d.id,d.file_name]))}} form={form} set={setForm}/><Field label="Référence du déblocage bancaire / notes" name="notes" form={form} set={setForm}/></>}{modal==='reserved_works'&&<><Field label="Intitulé du travail" name="label" form={form} set={setForm} required/>
   <SelectField
  label="Pièce concernée"
  name="room"
  options={diyRooms}
  form={form}
  set={setForm}
/>
   <Field label="Description / pièces concernées" name="description" form={form} set={setForm}/><Field label="Budget estimé (€)" name="estimated_budget" type="number" form={form} set={setForm}/><Field label="Coût des matériaux (€)" name="materials_cost" type="number" form={form} set={setForm}/><Field label="Coût main-d'œuvre / sous-traitance (€)" name="labor_cost" type="number" form={form} set={setForm}/><Field label="Autres dépenses réelles (€)" name="actual_amount" type="number" form={form} set={setForm}/><Field label="Fournisseur / entreprise" name="supplier_name" form={form} set={setForm}/><SelectField label="Avancement" name="status" options={['to_do','in_progress','done']} labels={{to_do:'À faire',in_progress:'En cours',done:'Terminé'}} form={form} set={setForm}/><Field label="Date prévue" name="planned_date" type="date" form={form} set={setForm}/><SelectField label="Facture / justificatif associé" name="document_id" options={["",...rows.documents.map((d:Row)=>d.id)]} labels={{"":"Aucun document associé",...Object.fromEntries(rows.documents.map((d:Row)=>[d.id,d.file_name]))}} form={form} set={setForm}/><Field label="Notes" name="notes" form={form} set={setForm}/></>}<div className="modal-actions"><button type="button" className="secondary" onClick={()=>setModal('')}>Annuler</button><button type="submit" className="primary" disabled={busy}>{busy?'Enregistrement…':'Enregistrer'}</button></div></form></div>}
 {materialModal&&(
  <div className="modal-backdrop">
    <form className="modal" onSubmit={saveMaterial}>
      <div className="modal-header">
        <h2>{materialEditId?'Modifier un matériau':'Ajouter un matériau'}</h2>
        <button type="button" className="secondary" onClick={()=>setMaterialModal(false)}>
          <X size={16}/>
        </button>
      </div>

      <Field label="Nom du matériau" name="name" form={materialForm} set={setMaterialForm} required/>
      <Field label="Quantité" name="quantity" type="number" form={materialForm} set={setMaterialForm} required/>
      <Field label="Unité (m², m³, unité...)" name="unit" form={materialForm} set={setMaterialForm}/>
      <Field label="Prix unitaire TTC (€)" name="unit_price" type="number" form={materialForm} set={setMaterialForm}/>
      <Field label="Remarques" name="notes" form={materialForm} set={setMaterialForm}/>

      <div className="modal-actions">
        <button type="button" className="secondary" onClick={()=>setMaterialModal(false)}>
          Annuler
        </button>
        <button type="submit" className="primary" disabled={busy}>
          Enregistrer
        </button>
      </div>
    </form>
  </div>
)}
 {reservedItemModal&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setReservedItemModal(false)}}>
  <form className="modal" onSubmit={saveReservedWorkItem}>
    <div className="modal-head"><h2>{reservedItemEditId?'Modifier une ligne':reservedItemForm.item_type==='labor'?'Ajouter de la main-d’œuvre':'Ajouter un matériau'}</h2><button type="button" className="icon-btn" onClick={()=>setReservedItemModal(false)}><X/></button></div>
    <SelectField label="Type de ligne" name="item_type" options={['material','labor']} labels={{material:'Matériau',labor:'Main-d’œuvre'}} form={reservedItemForm} set={setReservedItemForm}/>
    <Field label="Désignation" name="label" form={reservedItemForm} set={setReservedItemForm} required/>
    <Field label="Quantité" name="quantity" type="number" form={reservedItemForm} set={setReservedItemForm} required/>
    <Field label="Unité (m², m³, unité, heure…)" name="unit" form={reservedItemForm} set={setReservedItemForm}/>
    <Field label="Prix unitaire TTC (€)" name="unit_price" type="number" form={reservedItemForm} set={setReservedItemForm}/>
    <Field label="Notes" name="notes" form={reservedItemForm} set={setReservedItemForm}/>
    <div className="modal-actions"><button type="button" className="secondary" onClick={()=>setReservedItemModal(false)}>Annuler</button><button type="submit" className="primary" disabled={busy}>{busy?'Enregistrement…':'Enregistrer'}</button></div>
  </form>
</div>}
  {editingDocument&&<div className="modal-backdrop">
  <div className="modal">
    <div className="modal-head">
      <h2>Modifier le document</h2>
      <button type="button" className="icon-btn" onClick={()=>setEditingDocument(null)}>
        <X/>
      </button>
    </div>

    <label className="form-field">
      Nom du document
      <input
        value={documentName}
        onChange={e=>setDocumentName(e.target.value)}
        required
      />
    </label>

    <label className="form-field">
      Catégorie
      <select
        value={documentCategory}
        onChange={e=>setDocumentCategory(e.target.value)}
      >
        {documentCategories.map(c=><option key={c} value={c}>{c}</option>)}
      </select>
    </label>

    <div className="modal-actions">
      <button type="button" className="secondary" onClick={()=>setEditingDocument(null)}>
        Annuler
      </button>
      <button className="primary" onClick={saveDocumentChanges} disabled={busy||!documentName.trim()}>
        {busy?'Enregistrement…':'Enregistrer'}
      </button>
    </div>
  </div>
</div>}
 </div>
}
function estimatedLoanPayment(loan:Row){const capital=Number(loan.remaining_capital||0),months=Number(loan.duration_months||0),rate=Number(loan.annual_rate||0)/1200;if(!capital||!months)return 0;if(rate===0)return capital/months;return capital*rate/(1-Math.pow(1+rate,-months));}
function buildLoanSchedule(loan:Row){let balance=Number(loan.remaining_capital||0);const rate=Number(loan.annual_rate||0)/1200;const payment=Number(loan.monthly_payment||estimatedLoanPayment(loan));const insurance=Number(loan.insurance_monthly||0);const start=loan.next_payment_date||loan.start_date||new Date().toISOString().slice(0,10);const base=new Date(start+'T12:00:00');const result:Row[]=[];for(let i=1;i<=12&&balance>0.01;i++){const interest=balance*rate;const principal=Math.min(balance,Math.max(0,payment-interest));balance=Math.max(0,balance-principal);const due=new Date(base);due.setMonth(due.getMonth()+i-1);result.push({month:i,date:due.toISOString().slice(0,10),interest,principal,insurance,balance});if(principal<=0)break;}return result;}
function Logo(){
  return (
    <div className="logo">
     <img src={logo} alt="BatiHome" />
    </div>
  );
}
function Stat({label,value,icon}:any){return <div className="stat"><div className="stat-top"><span>{label}</span>{icon&&<i>{icon}</i>}</div><b>{value}</b></div>}
function PageHead({title,desc,onAdd}:any){return <div className="page-head"><div><h2>{title}</h2><p>{desc}</p></div><button className="primary" onClick={onAdd}><Plus size={16}/> Ajouter</button></div>}
function DataTable({rows,cols,onDelete,onEdit,table}:any){
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {cols.map((c:any)=><th key={c[0]}>{c[0]}</th>)}
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r:Row)=>
            <tr key={r.id}>
              {cols.map((c:any)=>
                <td key={c[1]}>
                  {c[2]==='money'
                    ? money(r[c[1]])
                    : c[2]==='status'
                    ? <span className="status">{statusLabels[r[c[1]]]||r[c[1]]}</span>
                    : c[1].includes('date')
                    ? date(r[c[1]])
                    : r[c[1]]||'—'}
                </td>
              )}
              <td>
               {onEdit&&<button className="secondary" onClick={()=>onEdit(table,r)}>
  Modifier
</button>}
                <button className="danger-icon" onClick={()=>onDelete(r.id)}>
                  <Trash2 size={15}/>
                </button>
              </td>
            </tr>
          )}
        </tbody>
      </table>
      {!rows.length&&<div className="empty">Aucune donnée pour le moment.</div>}
    </div>
  );
}
function Recent({rows}:any){const all=[...rows.quotes.map((x:Row)=>({name:'Devis · '+(x.company_name||x.reference),amount:x.total_ttc})),...rows.expenses.map((x:Row)=>({name:'Facture · '+(x.company_name||x.reference),amount:x.total_ttc}))].slice(0,5);return all.length?all.map((x:any,i:number)=><div className="list-row" key={i}><span>{x.name}</span><b>{money(x.amount)}</b></div>):<div className="empty">Aucune opération enregistrée.</div>}
function Field({label,name,form,set,type='text',required=false}:any){return <label className="form-field">{label}<input required={required} type={type} step={type==='number'?'0.01':undefined} value={form[name]??''} onChange={e=>set((p:Row)=>({...p,[name]:e.target.value}))}/></label>}
function SelectField({label,name,options,labels,form,set}:any){return <label className="form-field">{label}<select value={form[name]??options[0]} onChange={e=>set((p:Row)=>({...p,[name]:e.target.value}))}>{options.map((o:string)=><option value={o} key={o}>{labels?.[o]||o}</option>)}</select></label>}
