CREATE TABLE excluded_pairs (
  group_id TEXT NOT NULL,
  first_id TEXT NOT NULL,
  second_id TEXT NOT NULL,
  PRIMARY KEY (group_id, first_id, second_id),
  FOREIGN KEY (group_id, first_id) REFERENCES participants (group_id, id) ON DELETE CASCADE,
  FOREIGN KEY (group_id, second_id) REFERENCES participants (group_id, id) ON DELETE CASCADE,
  CHECK (first_id < second_id)
) STRICT;

CREATE INDEX excluded_pairs_second ON excluded_pairs (group_id, second_id);
