# Security policy

English | [中文](SECURITY.cn.md)

## Reporting a vulnerability
Report vulnerabilities privately to **contact@openstatera.org** (subject: "Security") or through GitHub's private vulnerability reporting in this repository.
Please include affected version, description and reproduction steps.
We confirm receipt within 5 working days and aim to provide a fix or mitigation
within 90 days. Coordinated disclosure is preferred.

## Known limits
An agent with a shell under the manager's own user account can go around the gateway. Set an approval passcode and separate
the accounts, see [docs/protect.md](docs/protect.md#what-this-does-not-protect-against).

## Supported versions
The latest minor release receives security fixes. <!-- TODO: define support period (CRA) -->

## CRA
Actively exploited vulnerabilities and severe incidents are reported as required by the
EU Cyber Resilience Act. An SBOM (CycloneDX) is published with every release.

See `docs/security.txt.example` for the `/.well-known/security.txt` template.
