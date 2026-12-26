-- TimescaleDB: plant structure and sensor readings. This is the agreed schema (only IF NOT EXISTS added
-- so the script can run again). Run it with scripts/init_db.py.

CREATE EXTENSION IF NOT EXISTS timescaledb;

CREATE TABLE IF NOT EXISTS project (
    id VARCHAR(30) PRIMARY KEY,

    tenant_id VARCHAR(30) NOT NULL,

    plant_name VARCHAR(100) NOT NULL,
    plant_address VARCHAR(255),
    plant_city VARCHAR(100),
    plant_pincode VARCHAR(10),
    plant_contact_number VARCHAR(20),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (tenant_id, plant_name)
);

CREATE TABLE IF NOT EXISTS plc (
    id VARCHAR(30) PRIMARY KEY,

    project_id VARCHAR(30) NOT NULL,
    plc_name VARCHAR(100) NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_plc_project
        FOREIGN KEY (project_id)
        REFERENCES project(id)
        ON DELETE RESTRICT,

    UNIQUE (project_id, plc_name)
);

CREATE TABLE IF NOT EXISTS sensor_info (
    id VARCHAR(30) PRIMARY KEY,

    plc_id VARCHAR(30) NOT NULL,

    sensor_name VARCHAR(100) NOT NULL,
    sensor_type VARCHAR(50) NOT NULL,
    memory_address VARCHAR(100) NOT NULL,

    unit VARCHAR(30),

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_sensor_plc
        FOREIGN KEY (plc_id)
        REFERENCES plc(id)
        ON DELETE RESTRICT,

    UNIQUE (plc_id, sensor_name)
);

CREATE TABLE IF NOT EXISTS sensor_data (
    recorded_at TIMESTAMPTZ NOT NULL,

    sensor_id VARCHAR(30) NOT NULL,

    sensor_value DOUBLE PRECISION NOT NULL,

    quality SMALLINT NOT NULL DEFAULT 0,

    received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT pk_sensor_data
        PRIMARY KEY (sensor_id, recorded_at),

    CONSTRAINT fk_sensor_data_sensor
        FOREIGN KEY (sensor_id)
        REFERENCES sensor_info(id)
        ON DELETE RESTRICT,

    CONSTRAINT chk_sensor_quality
        CHECK (quality IN (0, 1, 2))
)
WITH (
    tsdb.hypertable,
    tsdb.partition_column = 'recorded_at',
    tsdb.chunk_interval = '1 day',
    tsdb.segmentby = 'sensor_id',
    tsdb.orderby = 'recorded_at DESC'
);
