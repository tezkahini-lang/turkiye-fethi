<?php
return [
    'publisher_id'=>env('ADMOB_PUBLISHER_ID','pub-3109313840306338'),
    'customer_id'=>env('ADMOB_CUSTOMER_ID','2968685061'),
    'app_id'=>env('ADMOB_APP_ID','ca-app-pub-3109313840306338~1877392015'),
    'unit'=>env('ADMOB_REWARDED_UNIT','ca-app-pub-3109313840306338/4572516733'),
    'eligible'=>array_filter(explode(',',env('ADMOB_ELIGIBLE_PLAYERS',''))),
];
