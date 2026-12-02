-- Photos supplémentaires d'une visite, affichées en carrousel dans la fenêtre de détail.
-- La photo principale reste BT_Tour.image_url (carte de la visite et première photo du carrousel).
-- `position` donne l'ordre d'affichage choisi dans l'administration (0 = première photo après la principale).
CREATE TABLE IF NOT EXISTS `BT_Tour_Image` (
  `id` int NOT NULL AUTO_INCREMENT,
  `tour_id` int NOT NULL,
  `image_url` varchar(255) NOT NULL,
  `position` smallint unsigned NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  KEY `idx_tour_image_order` (`tour_id`, `position`),
  CONSTRAINT `fk_tour_image_tour` FOREIGN KEY (`tour_id`) REFERENCES `BT_Tour` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- L'enregistrement d'une visite remplace sa liste de photos : l'utilisateur applicatif doit pouvoir supprimer dans cette table.
-- À exécuter avec un compte administrateur MySQL (remplacer `barcelonaguide` et `app_user` par les vrais noms), ou depuis le hPanel :
-- GRANT DELETE ON `barcelonaguide`.`BT_Tour_Image` TO 'app_user'@'%';
