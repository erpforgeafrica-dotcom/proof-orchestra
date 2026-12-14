# Campaign Plan

## Target
- Live URL: ${AUDIT_BASE_URL}
- Authorized by: ____________________  Date: __________
- Scope (in): ________________________________________
- Scope (out): _______________________________________

## Orchestra
| Role | Agent | Port/profile | Evidence folder |
|---|---|---|---|
| Lead | orchestrator | $AUDIT_CDP_LEAD | ./lead/ |
| Solo | auditor-solo | $AUDIT_CDP_A | ./solo/ |
| Wiz | auditor-wiz | $AUDIT_CDP_B | ./wiz/ |
| Goldie | auditor-goldie | $AUDIT_CDP_C | ./goldie/ |
| Nova | auditor-nova | $AUDIT_CDP_D | ./nova/ |
| Chief | chief-auditor | — | ./chief/ |
| Monitor | project-monitor | — | ./monitor/ |
| Coordinator | coordinator-manager | — | ./00-brief/ |
| Rule enforcer | rule-enforcer | — | ./rules/ |
| Team coordinator | team-coordinator | — | ./lanes/ |

## Wave ledger
| Wave | Area | Status | Auditors | Fix stamps | Signed? |
|---|---|---|---|---|---|
| 0 | Health/auth/baseline | | | | |
| 1 | Core academic | | | | |
| 2 | Students | | | | |
| 3 | Finance/inventory | | | | |
| 4 | CMS/comms | | | | |
| 5 | Settings/roles | | | | |
| 6 | HR/attendance/library | | | | |
| 7 | Cross-cutting | | | | |

## Baseline (record before first write)
Core table counts: __________________________________

## Exit criteria
- [ ] Every case has PASS / FAIL / BLOCKED / NOT TESTED with browser evidence
- [ ] Every FAIL fixed + re-verified by four fresh auditors, or adjudicated with evidence
- [ ] Full-route sweep: zero HTTP/console/exception/bad-request flags
- [ ] Prefix residue zero across all tables; baseline restored
- [ ] Six signatures present (orchestrator, chief, four auditors)
