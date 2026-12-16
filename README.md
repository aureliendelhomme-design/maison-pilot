# Maison Pilot — suivi de construction et de financement

Application web React + TypeScript + Vite + Supabase. L'application est conçue pour être utilisée en ligne sur ordinateur, tablette et smartphone par deux comptes ayant les mêmes droits sur un espace maison partagé.

## Fonctionnalités présentes

- Connexion et création de compte par e-mail.
- Création d'un espace maison et ajout du second utilisateur depuis l'application (son compte doit d'abord exister).
- Tableau de bord : budget global, devis acceptés, dépenses réglées et capital restant dû.
- Devis : saisie, classement par corps de métier et statuts reçu / accepté / refusé.
- Factures : saisie, montant payé, reste à payer et échéance.
- Budget détaillé : enveloppe prévisionnelle par corps de métier, comparée au total des factures enregistrées pour le même poste.
- Prêts : plusieurs crédits, taux, durée, mensualité, assurance et capital restant dû.
- Échéancier indicatif : calcul des intérêts, du capital remboursé, de l'assurance et du capital restant sur les 12 prochaines échéances.
- Documents : stockage privé des PDF et images avec lien temporaire d'ouverture.
- Annuaire des entreprises.

## Fonctions à terminer dans les prochaines itérations

- Import de devis et factures PDF avec extraction automatique des champs et écran de validation. L'import documentaire actuel stocke les PDF, mais ne lit pas encore leur contenu.
- OCR des PDF scannés.
- Journal de paiements / acomptes distincts pour chaque facture.
- Échéancier bancaire contractuel complet (toutes les échéances), intégrant les éventuels paliers, différés, modulation et remboursement anticipé. La simulation actuelle est indicative et ne remplace pas le tableau de la banque.
- Notifications et rappels automatiques.

## Prérequis

- Node.js 20 ou plus récent.
- Un projet Supabase.
- Un compte GitHub et un compte Vercel pour la mise en ligne.

## 1. Configurer Supabase

1. Ouvrir le projet Supabase.
2. Dans le menu de gauche, ouvrir **SQL Editor**.
3. Cliquer sur **New query**.
4. Ouvrir le fichier `supabase/schema.sql` dans le projet, copier tout son contenu et le coller dans la requête SQL.
5. Cliquer sur **Run**.
6. Si une erreur apparaît, copier le message rouge complet (y compris la ligne indiquée) avant de relancer le script : cela permettra de corriger la cause exacte.
7. Dans **Project Settings > API**, récupérer l'URL du projet et la clé publique `anon` / `publishable`.

Le script est prévu pour pouvoir être relancé : les tables et index sont créés s'ils n'existent pas et les règles RLS portant les noms du projet sont recréées.

## 2. Configurer l'application

À la racine du dossier `maison-pilot` :

```bash
npm install
```

Créer un fichier `.env` à partir de `.env.example`, puis renseigner :

```env
VITE_SUPABASE_URL=https://VOTRE-PROJET.supabase.co
VITE_SUPABASE_ANON_KEY=VOTRE_CLE_PUBLIQUE_ANON_OU_PUBLISHABLE
```

Ne jamais utiliser la clé `service_role` dans le navigateur ou dans une variable commençant par `VITE_`.

Lancer en local :

```bash
npm run dev
```

Ouvrir l'adresse locale affichée par Vite.

## 3. Créer et partager l'espace maison

1. Créer le premier compte depuis la page Maison Pilot.
2. Se connecter et créer l'espace maison.
3. Créer le second compte avec son adresse e-mail depuis la page d'inscription.
4. Revenir avec le premier compte et cliquer sur **Inviter le second utilisateur** dans le menu latéral.
5. Saisir l'adresse e-mail exacte du second compte.

Les deux comptes ont les mêmes droits de lecture, ajout, modification et suppression sur les données de leur espace. Les règles RLS empêchent un compte extérieur d'accéder aux données.

## 4. Déployer en ligne avec Vercel

1. Envoyer le dossier du projet dans un dépôt GitHub privé.
2. Sur Vercel, choisir **Add New > Project** et importer le dépôt.
3. Framework : **Vite** ; commande de build : `npm run build` ; dossier de sortie : `dist`.
4. Dans **Settings > Environment Variables**, ajouter `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY`.
5. Déployer.
6. Dans Supabase > Authentication > URL Configuration, ajouter l'adresse `*.vercel.app` fournie par Vercel dans les URL autorisées.

## Sécurité et limites

- Les documents sont stockés dans un bucket privé et ouverts avec des liens temporaires.
- Les règles RLS filtrent les données par espace maison.
- Le suivi des prêts est une simulation basée sur les paramètres renseignés. Toujours vérifier avec le tableau d'amortissement officiel de la banque.
- La clé publique Supabase est prévue pour l'application cliente ; la sécurité repose sur les règles RLS. La clé `service_role` ne doit jamais être publiée.

## Module Constructeur – CCMI (ajout V3)

Le module **Constructeur** ajoute :
- une fiche de contrat CCMI (constructeur, référence, prix, dépôt de garantie, dates et notes/avenants) ;
- un registre des appels de fonds (jalon, pourcentage cumulé indiqué au contrat, montant appelé, déjà payé, échéance, statut et prêt associé) ;
- un suivi détaillé des travaux réservés (budget estimé, matériaux, main-d'œuvre/sous-traitance, autres dépenses, fournisseur, date, avancement et notes).

### Mise à jour Supabase

Si la base V2 est déjà installée, exécuter **une seule fois** le fichier `supabase/migration_constructor_ccmi.sql` dans Supabase > SQL Editor > New query > Run. Ne pas réexécuter le schéma initial complet pour cette mise à jour.

Pour une nouvelle installation, utiliser le `supabase/schema.sql` complet.

### Important – appels de fonds CCMI

La trame standard est basée sur les plafonds cumulés de l’article R.231-7 : 15 % à l’ouverture du chantier, 25 % aux fondations, 40 % aux murs, 60 % hors d’eau, 75 % cloisons/hors d’air, 95 % équipements, puis le solde à la réception. Le dépôt déjà versé est déduit du premier jalon de 15 %. Le pourcentage à enregistrer doit être celui correspondant à l'appel exigible et au contrat signé. Le contrat, les éventuels avenants et les conditions légales applicables restent déterminants. Les montants sont préremplis à partir du prix CCMI saisi, mais doivent être contrôlés et modifiés selon le contrat signé. Le modèle standard ne couvre pas les maisons à éléments préfabriqués (article R.231-7-1), ni toutes les modalités spécifiques de garantie de remboursement.

Les appels de fonds, les déblocages bancaires et les règlements sont suivis séparément : associer éventuellement un prêt à un appel ne comptabilise pas automatiquement un paiement.
