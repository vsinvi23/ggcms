# Log analytics with ML: root cause hints, anomaly detection and log parsing

## Why it matters
Support teams spend hours reading logs to find a root cause. The 2019 notes propose a three-stage ML use case for product logs: first-hand root-cause prediction, failure prediction for SaaS, and behaviour/anomaly analysis for suspicious activity. The idea is still current (AIOps, log anomaly detection) and a good small design exercise.

## Core ideas
- **Log line anatomy** (syslog style, per `/var/log/messages` notes): five parts: date and time, host name, program, process id in square brackets, and the message.
- **Log parsing**: turning free-text lines into structured fields so they can be counted, grouped and modelled.
- **Log template**: the constant part of a message with variable parts (IPs, ids) masked, so thousands of lines collapse into a few event types.
- **Anomaly detection**: flagging sequences or frequencies that deviate from normal behaviour, usually unsupervised (see [ML unsupervised](../04-ML-Statistics-DataScience/03-unsupervised-learning-clustering-and-dimensionality-reduction.md)).
- **Impact tree**: a decision structure that maps a failing component to the services and features it affects.
- **Code as data source**: the notes suggest learning from the product's source code which error conditions exist and how they are handled, to point at likely solution areas.

## How it works
Staged use case from the notes:
1. **Stage 1, support**: analyse logs to predict the root cause quickly and act.
2. **Stage 2, SaaS and cloud**: predict failures or potential issues before they occur.
3. **Stage 3, security behaviour**: detect suspicious patterns by IP, data and operations. Existing logs may be insufficient, so extra logging or network capture may be needed.

Value claimed: fewer clarifying questions and less log-reading time (cost reduction), better product quality from in-house test-log analysis, and a reusable framework that could be offered as a service.

Data sources (generalised): component error, debug and audit logs, database error logs, system message logs, application-server logs, client API logs, monitoring logs and cron logs, plus source code.

Solution objectives: suggest possible causes from earlier trained data; predict the nature of the error; infer root cause from sequence and pattern; flag anomalies in log patterns against a user, client or system; combine with critical-service logs and an impact tree. Insights to expose: API call frequency and responses, user load patterns, feature usage changes, customer action lists, filtering by date and error.

```mermaid
flowchart LR
  L[Raw logs] --> P[Parse + template]
  P --> F[Features: counts, sequences, rates]
  F --> M[Model: classify cause or detect anomaly]
  M --> I[Impact tree + insights]
  I --> S[Support / alerts]
```

## Example
Parse the syslog line from the notes (host `suse1`, program `dhcpcd`, PID 3022, DHCP lease renewal on `eth0`):

```python
import re

line = "Nov  5 20:32:42 suse1 dhcpcd[3022]: eth0: renewing lease of 192.168.198.128"
pat = re.compile(r"^(?P<ts>\w{3}\s+\d+\s[\d:]{8})\s(?P<host>\S+)\s"
                 r"(?P<prog>[^\[:]+)(?:\[(?P<pid>\d+)\])?:\s(?P<msg>.*)$")
rec = pat.match(line).groupdict()
print(rec)
# {'ts': 'Nov  5 20:32:42', 'host': 'suse1', 'prog': 'dhcpcd', 'pid': '3022',
#  'msg': 'eth0: renewing lease of 192.168.198.128'}

# template: mask variable tokens so similar lines group together
template = re.sub(r"\d+\.\d+\.\d+\.\d+", "<IP>", rec["msg"])
print(template)   # eth0: renewing lease of <IP>
```

Syslog lines carry no year; add it from file metadata (the notes' example date was in 2014).

## Pitfalls and misconceptions
- Logs are not labelled; supervised root-cause prediction needs historical tickets linked to log windows.
- Frequency alone misses sequence problems; use order-aware features.
- Anomalous is not the same as bad (a release or traffic spike looks anomalous).
- Logs can contain personal data and secrets; mask before using them for training.
- Predicting from logs only works if the right events are logged; add logging where blind.

## Interview questions
1. **What fields does a syslog line have?** Timestamp, host, program, PID, message.
2. **How do you turn free text logs into features?** Parse, mask variables into templates, then count templates per time window or build sequences.
3. **Unsupervised or supervised for logs?** Unsupervised for anomaly detection without labels; supervised when tickets give labelled root causes.
4. **What is an impact tree?** A dependency-based map of which services a failing component affects.
5. **Why add logging for security analytics?** Existing logs may lack IP, data or operation detail needed to spot abuse.

## Recap
- Parse, template, featurise, model.
- Three stages: support triage, failure prediction, behaviour analytics.
- Combine log patterns with service dependencies.
- Expect label scarcity; start with anomaly detection.
- Sanitise logs before reuse.

## Sources
- `ML/ALL.md` p.021 "Log Analytics" (internal component names generalised), p.022 "Resources" (syslog format article and a Python log parsing article; screenshots not viewed)
