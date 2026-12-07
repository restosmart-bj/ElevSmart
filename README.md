# ElevSmart V1 (version à plat, tous les fichiers à la racine)
Mise en ligne : GitHub Pages (dépôt public > Settings > Pages > branche main, dossier / root).
Firebase : Authentification Email/Mot de passe, Firestore (coller firestore.rules), domaine GitHub Pages dans Authentification > Paramètres > Domaines autorisés. N'active pas Storage ni Blaze.
Cloudinary : cloud name et preset dans config.js (preset ElevSmart en mode Unsigned, livraison PDF autorisée).
Admin : crée ton compte puis Firestore > users > ton document > role = admin.
