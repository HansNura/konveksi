<?php

return [
    'po_approval_threshold' => (float) env('PO_APPROVAL_THRESHOLD', 5000000),
    'gr_tolerance_percent' => (float) env('GR_TOLERANCE_PERCENT', 5),
    'fabric_consumption_default' => (float) env('FABRIC_CONSUMPTION_DEFAULT', 2.5),
];
