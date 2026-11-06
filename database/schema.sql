CREATE TABLE users (
    id             NUMBER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name           VARCHAR2(100) NOT NULL,
    email          VARCHAR2(255) NOT NULL UNIQUE,
    password_hash  VARCHAR2(256) NOT NULL
);

CREATE TABLE study_sessions (
    id            NUMBER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id       NUMBER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    subject       VARCHAR2(100) NOT NULL,
    study_date    DATE NOT NULL,
    start_hour    NUMBER(2) NOT NULL CHECK (start_hour BETWEEN 0 AND 23),
    duration_min  NUMBER(4) NOT NULL CHECK (duration_min BETWEEN 5 AND 720),
    focus         NUMBER(1) NOT NULL CHECK (focus BETWEEN 1 AND 5),
    score         NUMBER(5,2) CHECK (score BETWEEN 0 AND 100)
);

CREATE INDEX idx_sessions_user_date ON study_sessions (user_id, study_date);

CREATE TABLE flashcards (
    id        NUMBER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id   NUMBER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    subject   VARCHAR2(100) NOT NULL,
    front     VARCHAR2(500) NOT NULL,
    back      VARCHAR2(1000) NOT NULL
);

CREATE INDEX idx_cards_user ON flashcards (user_id, subject);
