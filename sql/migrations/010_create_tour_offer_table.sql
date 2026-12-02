-- Une visite peut être proposée dans plusieurs catégories (privé, petit groupe, scolaire), avec une capacité propre à chacune.
-- Les textes, photos et durée restent uniques dans BT_Tour : seule la capacité dépend de la catégorie.
CREATE TABLE IF NOT EXISTS `BT_Tour_Offer` (
  `id` int NOT NULL AUTO_INCREMENT,
  `tour_id` int NOT NULL,
  `group_type` varchar(20) NOT NULL,
  `capacity` smallint unsigned NOT NULL,
  PRIMARY KEY (`id`),
  -- Une seule offre par catégorie pour une même visite
  UNIQUE KEY `uniq_tour_offer_type` (`tour_id`, `group_type`),
  KEY `idx_tour_offer_type` (`group_type`),
  CONSTRAINT `fk_tour_offer_tour` FOREIGN KEY (`tour_id`) REFERENCES `BT_Tour` (`id`) ON DELETE CASCADE,
  CONSTRAINT `chk_tour_offer_group_type` CHECK (`group_type` IN ('private', 'small', 'school')),
  CONSTRAINT `chk_tour_offer_capacity` CHECK (`capacity` >= 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Reprise des données : chaque visite existante devient une visite avec une seule offre (sa catégorie et sa capacité actuelles).
-- INSERT IGNORE : la migration peut être relancée sans créer de doublon.
INSERT IGNORE INTO `BT_Tour_Offer` (`tour_id`, `group_type`, `capacity`)
SELECT `id`, `group_type`, GREATEST(1, ROUND(`price`))
FROM `BT_Tour`;

-- Les colonnes BT_Tour.group_type et BT_Tour.price sont conservées (recopie de la première offre) pour ne rien casser,
-- mais le site et l'administration lisent désormais BT_Tour_Offer.

-- L'enregistrement d'une visite remplace ses offres : l'utilisateur applicatif doit pouvoir supprimer dans cette table.
-- À exécuter avec un compte administrateur MySQL (remplacer `barcelonaguide` et `app_user` par les vrais noms), ou depuis le hPanel :
-- GRANT DELETE ON `barcelonaguide`.`BT_Tour_Offer` TO 'app_user'@'%';
