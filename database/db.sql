create database if not exists heroes_game;
create user if not exists 'admin'@'localhost' identified by 'race01';
grant all privileges on heroes_game.* to 'admin'@'localhost';

use heroes_game;

create table if not exists users (
    id int auto_increment primary key,
    username varchar(32) unique not null,
    password_hash varchar(60) not null,
    email varchar(254) unique not null,
    avatar varchar(255) not null,
    points int not null
);

create table if not exists cards (
    id int auto_increment primary key,
    alias varchar(64) unique not null,
    cost int not null,
    description text not null,
    attack_point int not null,
    defence_point int not null,
    img varchar(255) not null
);

create table if not exists match_history (
    id int auto_increment primary key,
    player1_id int,
    player2_id int,
    winner_id int,
    match_date datetime default current_timestamp,
    
    foreign key (player1_id) references users(id) on delete set null,
    foreign key (player2_id) references users(id) on delete set null,
    foreign key (winner_id) references users(id) on delete set null
);


insert ignore into cards (alias, cost, description, attack_point, defence_point, img) values 
('Ant-Man', 1, 'Scott Lang is a clever thief who uses a special suit to become the size of an ant.', 1, 3, 'antMan.jpg'),
('Hawkeye', 1, 'Clint Barton is a master archer and a brave secret agent of S.H.I.E.L.D.', 4, 1, 'hawkeye.webp'),
('Black Widow', 1, 'Natasha Romanoff is a famous Russian spy who became a top hero and Avenger.', 3, 2, 'blackWidow.jpg'),
('Mysterio', 1, 'Quentin Beck is a former movie worker who uses visual illusions to commit crimes.', 0, 5, 'mysterio.jpg'),
('Daredevil', 1, 'Matt Murdock is a blind lawyer by day and a fearless crime fighter by night.', 2, 3, 'daredevil.jpg'),
('Star-Lord', 2, 'Peter Quill is a human space explorer who leads the Guardians of the Galaxy.', 3, 2, 'starLord.png'),
('Red Skull', 2, 'Johann Schmidt is the cruel leader of Hydra and Captain America''s oldest enemy.', 2, 4, 'redSkull.jpg'),
('Deadpool', 2, 'Wade Wilson is a mutant mercenary who always jokes and knows he is in a game.', 1, 6, 'deadpoolCard.jpg'),
('Green Goblin', 2, 'Norman Osborn is a rich scientist who went mad and became Spider-Man''s worst enemy.', 4, 2, 'greenGoblin.jpg'),
('Gamora', 2, 'Raised by Thanos, Gamora is known as the deadliest female assassin in the galaxy.', 5, 1, 'gamora.jpg'),
('Drax', 2, 'Drax the Destroyer is a strong alien warrior who wants revenge against Thanos.', 3, 4, 'drax.jpg'),
('Spider-Man', 3, 'Peter Parker is a smart teenager who got spider powers from a radioactive bite.', 4, 4, 'spidermanCard.jpg'),
('Captain America', 3, 'Steve Rogers is a hero from World War II who fights with a special vibranium shield.', 2, 7, 'captainAmerica.jpg'),
('Wolverine', 3, 'Logan is a tough X-Men mutant with a metal skeleton and sharp claws.', 5, 3, 'wolverine.jpg'),
('Cyclops', 3, 'Scott Summers is the brave leader of the X-Men who shoots powerful energy from his eyes.', 6, 2, 'cyclop.png'),
('Ghost Rider', 3, 'Johnny Blaze made a deal with a demon and became a burning spirit of vengeance.', 4, 4, 'ghostRider.jpg'),
('Kingpin', 3, 'Wilson Fisk is a giant, powerful boss who controls all the crime in New York.', 2, 6, 'kingpin.jpg'),
('Carnage', 4, 'Cletus Kasady is a dangerous criminal who bonded with an evil alien symbiote.', 8, 2, 'carnage.jpg'),
('Groot', 4, 'Groot is a kind tree creature from space who always protects his friends.', 2, 9, 'groot.png'),
('Black Panther', 4, 'T''Challa is the noble king and protector of the hidden, high-tech country of Wakanda.', 5, 5, 'blackPanther.jpg'),
('Venom', 4, 'Eddie Brock is a reporter who wears a dark alien symbiote to fight his enemies.', 6, 4, 'venom.jpg'),
('Scarlet Witch', 5, 'Wanda Maximoff is a very powerful hero who uses chaos magic to change reality.', 9, 3, 'scarletWitch.jpg'),
('Iron Man', 5, 'Tony Stark is a billionaire genius who built a high-tech armor suit to save the world.', 6, 6, 'ironMan.jpg'),
('Magneto', 5, 'Erik Lehnsherr is a powerful mutant leader who can control any metal object.', 7, 5, 'magneto.webp'),
('Doctor Strange', 6, 'Stephen Strange is a former doctor who became the Sorcerer Supreme to protect Earth.', 5, 8, 'drStrange.webp'),
('Thor', 6, 'Thor is the prince of Asgard and the mighty God of Thunder.', 8, 7, 'thor.jpg'),
('Hulk', 7, 'Bruce Banner is a brilliant scientist who turns into a giant green monster when he is angry.', 10, 6, 'hulk.jpg'),
('Doctor Doom', 7, 'Victor von Doom is the brilliant and dangerous ruler of the country Latveria.', 7, 9, 'drDoom.png'),
('Mephisto', 8, 'Mephisto is a powerful demon lord from another dimension who steals human souls.', 8, 10, 'mephisto.jpg'),
('Thanos', 8, 'Thanos is a powerful alien warlord who wants to collect all the Infinity Stones.', 10, 12, 'thanosCard.jpg');