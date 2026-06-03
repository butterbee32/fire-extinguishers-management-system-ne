-- Run once if your database was created with 1.5_LB size option
-- psql or pgAdmin: execute against fems_db

UPDATE fire_extinguishers SET size = '2.5_LB' WHERE size = '1.5_LB';

ALTER TABLE fire_extinguishers DROP CONSTRAINT IF EXISTS fire_extinguishers_size_check;

ALTER TABLE fire_extinguishers
  ADD CONSTRAINT fire_extinguishers_size_check
  CHECK (size IN ('2.5_LB', '5_LB', '9_LB', '12_LB'));
