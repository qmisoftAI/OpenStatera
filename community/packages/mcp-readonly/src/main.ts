#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
import { loadCatalogs, serveStdio } from "./server.js";

serveStdio(loadCatalogs(process.env.OPENSTATERA_CATALOG_DIR ?? "./catalogs"));
