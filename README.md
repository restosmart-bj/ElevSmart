# ElevSmart - mise en ligne et sécurité
1. Firebase : Authentification Email/Mot de passe, Firestore (coller firestore.rules puis Publier). N'active pas Storage ni Blaze.
2. Firebase > Authentification > Paramètres > Domaines autorisés : restosmart-bj.github.io
3. Firebase > Authentification > Modèles > Réinitialisation du mot de passe > crayon > "Personnaliser l'URL de l'action" : https://restosmart-bj.github.io/ElevSmart/reset.html
4. Google Cloud > API et services > Identifiants > clé API du projet : restreindre aux sites web (référents) https://restosmart-bj.github.io/*
5. Cloudinary > Settings > Upload > preset ElevSmart (Non signé) : Allowed formats = jpg,jpeg,png,webp,gif,pdf,mp4,mov ; limiter la taille max.
6. GitHub > Settings > Pages : cocher "Enforce HTTPS".
7. Compte admin : créer le compte dans l'appli, puis Firestore > users > role = admin.
Ne jamais mettre l'API secret Cloudinary dans les fichiers.
