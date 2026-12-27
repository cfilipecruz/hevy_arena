// Both queries alias the owning connection as c. Check readiness in the
// same statement that reads starts or writes a private credential.
export const historyReady = `c.expires>unixepoch() AND c.page=0 AND c.credentials<>'' AND c.busy_until<=unixepoch()
  AND c.events_due>unixepoch() AND c.events_started=0 AND c.events_since>0 AND c.events_page=1
  AND NOT EXISTS (SELECT 1 FROM workout_events WHERE session=c.session)
  AND NOT EXISTS (SELECT 1 FROM activity_changes WHERE session=c.session)
  AND NOT EXISTS (SELECT 1 FROM activity WHERE session=c.session AND eligible IS NULL)
  AND (SELECT count(*) FROM activity WHERE session=c.session AND eligible=1)<=4096`
