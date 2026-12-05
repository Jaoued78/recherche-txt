# 🔍 Moteur de recherche dans des fichiers .txt

Un site simple hébergé sur Vercel qui permet de rechercher un mot-clé dans tous vos fichiers `.txt`.

## Structure du projet

```
├── api/
│   └── search.js       ← API serverless Vercel (backend)
├── data/
│   ├── recettes.txt    ← Vos fichiers .txt ici
│   ├── voyages.txt
│   └── culture.txt
├── public/
│   └── index.html      ← Le site web (frontend)
├── package.json
├── vercel.json
└── README.md
```

## Déploiement sur Vercel via GitHub

### 1. Créer le repo GitHub
- Créez un nouveau repo sur [github.com](https://github.com)
- Déposez tous les fichiers du projet dedans (respectez la structure)

### 2. Connecter à Vercel
- Allez sur [vercel.com](https://vercel.com) et connectez-vous
- Cliquez **"Add New Project"**
- Importez votre repo GitHub
- Laissez les paramètres par défaut, cliquez **Deploy**

### 3. C'est tout !
Vercel génère une URL automatiquement, ex: `https://votre-projet.vercel.app`

---

## Ajouter vos propres fichiers .txt

Déposez simplement n'importe quel fichier `.txt` dans le dossier `/data/`.
L'API les trouvera automatiquement sans configuration supplémentaire.

## Tester en local

```bash
npm install -g vercel
vercel dev
```

Ouvrez ensuite `http://localhost:3000`
