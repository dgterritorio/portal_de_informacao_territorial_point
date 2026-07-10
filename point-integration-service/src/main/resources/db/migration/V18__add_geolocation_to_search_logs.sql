-- Add geolocation fields to search_logs table for visitor geographic analytics
-- Uses MaxMind GeoLite2 database for IP-to-location mapping

ALTER TABLE search_logs
    ADD COLUMN IF NOT EXISTS country VARCHAR(100),
    ADD COLUMN IF NOT EXISTS region VARCHAR(100),
    ADD COLUMN IF NOT EXISTS city VARCHAR(100),
    ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION,
    ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;

-- Create indexes for efficient geolocation queries
CREATE INDEX IF NOT EXISTS idx_search_logs_country ON search_logs(country);
CREATE INDEX IF NOT EXISTS idx_search_logs_region ON search_logs(region);
CREATE INDEX IF NOT EXISTS idx_search_logs_city ON search_logs(city);
CREATE INDEX IF NOT EXISTS idx_search_logs_country_timestamp ON search_logs(country, timestamp DESC);

-- Add comments
COMMENT ON COLUMN search_logs.country IS 'Country name from IP geolocation (MaxMind GeoLite2)';
COMMENT ON COLUMN search_logs.region IS 'Region/state name from IP geolocation';
COMMENT ON COLUMN search_logs.city IS 'City name from IP geolocation';
COMMENT ON COLUMN search_logs.latitude IS 'Latitude coordinate from IP geolocation';
COMMENT ON COLUMN search_logs.longitude IS 'Longitude coordinate from IP geolocation';

