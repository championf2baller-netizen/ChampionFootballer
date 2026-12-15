// Static country list (isoCode, name, phonecode) extracted from country-state-city.
// Importing the full library pulls the entire state/city dataset (~8MB chunk) into
// the bundle; this list is all the UI needs up front. State/city data is loaded
// lazily via dynamic import('country-state-city') where required.
export type CountryLite = { isoCode: string; name: string; phonecode: string };

export const COUNTRIES: CountryLite[] = [
 {
  "isoCode": "AF",
  "name": "Afghanistan",
  "phonecode": "93"
 },
 {
  "isoCode": "AX",
  "name": "Aland Islands",
  "phonecode": "+358-18"
 },
 {
  "isoCode": "AL",
  "name": "Albania",
  "phonecode": "355"
 },
 {
  "isoCode": "DZ",
  "name": "Algeria",
  "phonecode": "213"
 },
 {
  "isoCode": "AS",
  "name": "American Samoa",
  "phonecode": "+1-684"
 },
 {
  "isoCode": "AD",
  "name": "Andorra",
  "phonecode": "376"
 },
 {
  "isoCode": "AO",
  "name": "Angola",
  "phonecode": "244"
 },
 {
  "isoCode": "AI",
  "name": "Anguilla",
  "phonecode": "+1-264"
 },
 {
  "isoCode": "AQ",
  "name": "Antarctica",
  "phonecode": "672"
 },
 {
  "isoCode": "AG",
  "name": "Antigua And Barbuda",
  "phonecode": "+1-268"
 },
 {
  "isoCode": "AR",
  "name": "Argentina",
  "phonecode": "54"
 },
 {
  "isoCode": "AM",
  "name": "Armenia",
  "phonecode": "374"
 },
 {
  "isoCode": "AW",
  "name": "Aruba",
  "phonecode": "297"
 },
 {
  "isoCode": "AU",
  "name": "Australia",
  "phonecode": "61"
 },
 {
  "isoCode": "AT",
  "name": "Austria",
  "phonecode": "43"
 },
 {
  "isoCode": "AZ",
  "name": "Azerbaijan",
  "phonecode": "994"
 },
 {
  "isoCode": "BS",
  "name": "The Bahamas",
  "phonecode": "+1-242"
 },
 {
  "isoCode": "BH",
  "name": "Bahrain",
  "phonecode": "973"
 },
 {
  "isoCode": "BD",
  "name": "Bangladesh",
  "phonecode": "880"
 },
 {
  "isoCode": "BB",
  "name": "Barbados",
  "phonecode": "+1-246"
 },
 {
  "isoCode": "BY",
  "name": "Belarus",
  "phonecode": "375"
 },
 {
  "isoCode": "BE",
  "name": "Belgium",
  "phonecode": "32"
 },
 {
  "isoCode": "BZ",
  "name": "Belize",
  "phonecode": "501"
 },
 {
  "isoCode": "BJ",
  "name": "Benin",
  "phonecode": "229"
 },
 {
  "isoCode": "BM",
  "name": "Bermuda",
  "phonecode": "+1-441"
 },
 {
  "isoCode": "BT",
  "name": "Bhutan",
  "phonecode": "975"
 },
 {
  "isoCode": "BO",
  "name": "Bolivia",
  "phonecode": "591"
 },
 {
  "isoCode": "BA",
  "name": "Bosnia and Herzegovina",
  "phonecode": "387"
 },
 {
  "isoCode": "BW",
  "name": "Botswana",
  "phonecode": "267"
 },
 {
  "isoCode": "BV",
  "name": "Bouvet Island",
  "phonecode": "0055"
 },
 {
  "isoCode": "BR",
  "name": "Brazil",
  "phonecode": "55"
 },
 {
  "isoCode": "IO",
  "name": "British Indian Ocean Territory",
  "phonecode": "246"
 },
 {
  "isoCode": "BN",
  "name": "Brunei",
  "phonecode": "673"
 },
 {
  "isoCode": "BG",
  "name": "Bulgaria",
  "phonecode": "359"
 },
 {
  "isoCode": "BF",
  "name": "Burkina Faso",
  "phonecode": "226"
 },
 {
  "isoCode": "BI",
  "name": "Burundi",
  "phonecode": "257"
 },
 {
  "isoCode": "KH",
  "name": "Cambodia",
  "phonecode": "855"
 },
 {
  "isoCode": "CM",
  "name": "Cameroon",
  "phonecode": "237"
 },
 {
  "isoCode": "CA",
  "name": "Canada",
  "phonecode": "1"
 },
 {
  "isoCode": "CV",
  "name": "Cape Verde",
  "phonecode": "238"
 },
 {
  "isoCode": "KY",
  "name": "Cayman Islands",
  "phonecode": "+1-345"
 },
 {
  "isoCode": "CF",
  "name": "Central African Republic",
  "phonecode": "236"
 },
 {
  "isoCode": "TD",
  "name": "Chad",
  "phonecode": "235"
 },
 {
  "isoCode": "CL",
  "name": "Chile",
  "phonecode": "56"
 },
 {
  "isoCode": "CN",
  "name": "China",
  "phonecode": "86"
 },
 {
  "isoCode": "CX",
  "name": "Christmas Island",
  "phonecode": "61"
 },
 {
  "isoCode": "CC",
  "name": "Cocos (Keeling) Islands",
  "phonecode": "61"
 },
 {
  "isoCode": "CO",
  "name": "Colombia",
  "phonecode": "57"
 },
 {
  "isoCode": "KM",
  "name": "Comoros",
  "phonecode": "269"
 },
 {
  "isoCode": "CG",
  "name": "Congo",
  "phonecode": "242"
 },
 {
  "isoCode": "CD",
  "name": "Democratic Republic of the Congo",
  "phonecode": "243"
 },
 {
  "isoCode": "CK",
  "name": "Cook Islands",
  "phonecode": "682"
 },
 {
  "isoCode": "CR",
  "name": "Costa Rica",
  "phonecode": "506"
 },
 {
  "isoCode": "CI",
  "name": "Cote D'Ivoire (Ivory Coast)",
  "phonecode": "225"
 },
 {
  "isoCode": "HR",
  "name": "Croatia",
  "phonecode": "385"
 },
 {
  "isoCode": "CU",
  "name": "Cuba",
  "phonecode": "53"
 },
 {
  "isoCode": "CY",
  "name": "Cyprus",
  "phonecode": "357"
 },
 {
  "isoCode": "CZ",
  "name": "Czech Republic",
  "phonecode": "420"
 },
 {
  "isoCode": "DK",
  "name": "Denmark",
  "phonecode": "45"
 },
 {
  "isoCode": "DJ",
  "name": "Djibouti",
  "phonecode": "253"
 },
 {
  "isoCode": "DM",
  "name": "Dominica",
  "phonecode": "+1-767"
 },
 {
  "isoCode": "DO",
  "name": "Dominican Republic",
  "phonecode": "+1-809 and 1-829"
 },
 {
  "isoCode": "TL",
  "name": "East Timor",
  "phonecode": "670"
 },
 {
  "isoCode": "EC",
  "name": "Ecuador",
  "phonecode": "593"
 },
 {
  "isoCode": "EG",
  "name": "Egypt",
  "phonecode": "20"
 },
 {
  "isoCode": "SV",
  "name": "El Salvador",
  "phonecode": "503"
 },
 {
  "isoCode": "GQ",
  "name": "Equatorial Guinea",
  "phonecode": "240"
 },
 {
  "isoCode": "ER",
  "name": "Eritrea",
  "phonecode": "291"
 },
 {
  "isoCode": "EE",
  "name": "Estonia",
  "phonecode": "372"
 },
 {
  "isoCode": "ET",
  "name": "Ethiopia",
  "phonecode": "251"
 },
 {
  "isoCode": "FK",
  "name": "Falkland Islands",
  "phonecode": "500"
 },
 {
  "isoCode": "FO",
  "name": "Faroe Islands",
  "phonecode": "298"
 },
 {
  "isoCode": "FJ",
  "name": "Fiji Islands",
  "phonecode": "679"
 },
 {
  "isoCode": "FI",
  "name": "Finland",
  "phonecode": "358"
 },
 {
  "isoCode": "FR",
  "name": "France",
  "phonecode": "33"
 },
 {
  "isoCode": "GF",
  "name": "French Guiana",
  "phonecode": "594"
 },
 {
  "isoCode": "PF",
  "name": "French Polynesia",
  "phonecode": "689"
 },
 {
  "isoCode": "TF",
  "name": "French Southern Territories",
  "phonecode": "262"
 },
 {
  "isoCode": "GA",
  "name": "Gabon",
  "phonecode": "241"
 },
 {
  "isoCode": "GM",
  "name": "The Gambia",
  "phonecode": "220"
 },
 {
  "isoCode": "GE",
  "name": "Georgia",
  "phonecode": "995"
 },
 {
  "isoCode": "DE",
  "name": "Germany",
  "phonecode": "49"
 },
 {
  "isoCode": "GH",
  "name": "Ghana",
  "phonecode": "233"
 },
 {
  "isoCode": "GI",
  "name": "Gibraltar",
  "phonecode": "350"
 },
 {
  "isoCode": "GR",
  "name": "Greece",
  "phonecode": "30"
 },
 {
  "isoCode": "GL",
  "name": "Greenland",
  "phonecode": "299"
 },
 {
  "isoCode": "GD",
  "name": "Grenada",
  "phonecode": "+1-473"
 },
 {
  "isoCode": "GP",
  "name": "Guadeloupe",
  "phonecode": "590"
 },
 {
  "isoCode": "GU",
  "name": "Guam",
  "phonecode": "+1-671"
 },
 {
  "isoCode": "GT",
  "name": "Guatemala",
  "phonecode": "502"
 },
 {
  "isoCode": "GG",
  "name": "Guernsey and Alderney",
  "phonecode": "+44-1481"
 },
 {
  "isoCode": "GN",
  "name": "Guinea",
  "phonecode": "224"
 },
 {
  "isoCode": "GW",
  "name": "Guinea-Bissau",
  "phonecode": "245"
 },
 {
  "isoCode": "GY",
  "name": "Guyana",
  "phonecode": "592"
 },
 {
  "isoCode": "HT",
  "name": "Haiti",
  "phonecode": "509"
 },
 {
  "isoCode": "HM",
  "name": "Heard Island and McDonald Islands",
  "phonecode": "672"
 },
 {
  "isoCode": "HN",
  "name": "Honduras",
  "phonecode": "504"
 },
 {
  "isoCode": "HK",
  "name": "Hong Kong S.A.R.",
  "phonecode": "852"
 },
 {
  "isoCode": "HU",
  "name": "Hungary",
  "phonecode": "36"
 },
 {
  "isoCode": "IS",
  "name": "Iceland",
  "phonecode": "354"
 },
 {
  "isoCode": "IN",
  "name": "India",
  "phonecode": "91"
 },
 {
  "isoCode": "ID",
  "name": "Indonesia",
  "phonecode": "62"
 },
 {
  "isoCode": "IR",
  "name": "Iran",
  "phonecode": "98"
 },
 {
  "isoCode": "IQ",
  "name": "Iraq",
  "phonecode": "964"
 },
 {
  "isoCode": "IE",
  "name": "Ireland",
  "phonecode": "353"
 },
 {
  "isoCode": "IL",
  "name": "Israel",
  "phonecode": "972"
 },
 {
  "isoCode": "IT",
  "name": "Italy",
  "phonecode": "39"
 },
 {
  "isoCode": "JM",
  "name": "Jamaica",
  "phonecode": "+1-876"
 },
 {
  "isoCode": "JP",
  "name": "Japan",
  "phonecode": "81"
 },
 {
  "isoCode": "JE",
  "name": "Jersey",
  "phonecode": "+44-1534"
 },
 {
  "isoCode": "JO",
  "name": "Jordan",
  "phonecode": "962"
 },
 {
  "isoCode": "KZ",
  "name": "Kazakhstan",
  "phonecode": "7"
 },
 {
  "isoCode": "KE",
  "name": "Kenya",
  "phonecode": "254"
 },
 {
  "isoCode": "KI",
  "name": "Kiribati",
  "phonecode": "686"
 },
 {
  "isoCode": "KP",
  "name": "North Korea",
  "phonecode": "850"
 },
 {
  "isoCode": "KR",
  "name": "South Korea",
  "phonecode": "82"
 },
 {
  "isoCode": "KW",
  "name": "Kuwait",
  "phonecode": "965"
 },
 {
  "isoCode": "KG",
  "name": "Kyrgyzstan",
  "phonecode": "996"
 },
 {
  "isoCode": "LA",
  "name": "Laos",
  "phonecode": "856"
 },
 {
  "isoCode": "LV",
  "name": "Latvia",
  "phonecode": "371"
 },
 {
  "isoCode": "LB",
  "name": "Lebanon",
  "phonecode": "961"
 },
 {
  "isoCode": "LS",
  "name": "Lesotho",
  "phonecode": "266"
 },
 {
  "isoCode": "LR",
  "name": "Liberia",
  "phonecode": "231"
 },
 {
  "isoCode": "LY",
  "name": "Libya",
  "phonecode": "218"
 },
 {
  "isoCode": "LI",
  "name": "Liechtenstein",
  "phonecode": "423"
 },
 {
  "isoCode": "LT",
  "name": "Lithuania",
  "phonecode": "370"
 },
 {
  "isoCode": "LU",
  "name": "Luxembourg",
  "phonecode": "352"
 },
 {
  "isoCode": "MO",
  "name": "Macau S.A.R.",
  "phonecode": "853"
 },
 {
  "isoCode": "MK",
  "name": "Macedonia",
  "phonecode": "389"
 },
 {
  "isoCode": "MG",
  "name": "Madagascar",
  "phonecode": "261"
 },
 {
  "isoCode": "MW",
  "name": "Malawi",
  "phonecode": "265"
 },
 {
  "isoCode": "MY",
  "name": "Malaysia",
  "phonecode": "60"
 },
 {
  "isoCode": "MV",
  "name": "Maldives",
  "phonecode": "960"
 },
 {
  "isoCode": "ML",
  "name": "Mali",
  "phonecode": "223"
 },
 {
  "isoCode": "MT",
  "name": "Malta",
  "phonecode": "356"
 },
 {
  "isoCode": "IM",
  "name": "Man (Isle of)",
  "phonecode": "+44-1624"
 },
 {
  "isoCode": "MH",
  "name": "Marshall Islands",
  "phonecode": "692"
 },
 {
  "isoCode": "MQ",
  "name": "Martinique",
  "phonecode": "596"
 },
 {
  "isoCode": "MR",
  "name": "Mauritania",
  "phonecode": "222"
 },
 {
  "isoCode": "MU",
  "name": "Mauritius",
  "phonecode": "230"
 },
 {
  "isoCode": "YT",
  "name": "Mayotte",
  "phonecode": "262"
 },
 {
  "isoCode": "MX",
  "name": "Mexico",
  "phonecode": "52"
 },
 {
  "isoCode": "FM",
  "name": "Micronesia",
  "phonecode": "691"
 },
 {
  "isoCode": "MD",
  "name": "Moldova",
  "phonecode": "373"
 },
 {
  "isoCode": "MC",
  "name": "Monaco",
  "phonecode": "377"
 },
 {
  "isoCode": "MN",
  "name": "Mongolia",
  "phonecode": "976"
 },
 {
  "isoCode": "ME",
  "name": "Montenegro",
  "phonecode": "382"
 },
 {
  "isoCode": "MS",
  "name": "Montserrat",
  "phonecode": "+1-664"
 },
 {
  "isoCode": "MA",
  "name": "Morocco",
  "phonecode": "212"
 },
 {
  "isoCode": "MZ",
  "name": "Mozambique",
  "phonecode": "258"
 },
 {
  "isoCode": "MM",
  "name": "Myanmar",
  "phonecode": "95"
 },
 {
  "isoCode": "NA",
  "name": "Namibia",
  "phonecode": "264"
 },
 {
  "isoCode": "NR",
  "name": "Nauru",
  "phonecode": "674"
 },
 {
  "isoCode": "NP",
  "name": "Nepal",
  "phonecode": "977"
 },
 {
  "isoCode": "BQ",
  "name": "Bonaire, Sint Eustatius and Saba",
  "phonecode": "599"
 },
 {
  "isoCode": "NL",
  "name": "Netherlands",
  "phonecode": "31"
 },
 {
  "isoCode": "NC",
  "name": "New Caledonia",
  "phonecode": "687"
 },
 {
  "isoCode": "NZ",
  "name": "New Zealand",
  "phonecode": "64"
 },
 {
  "isoCode": "NI",
  "name": "Nicaragua",
  "phonecode": "505"
 },
 {
  "isoCode": "NE",
  "name": "Niger",
  "phonecode": "227"
 },
 {
  "isoCode": "NG",
  "name": "Nigeria",
  "phonecode": "234"
 },
 {
  "isoCode": "NU",
  "name": "Niue",
  "phonecode": "683"
 },
 {
  "isoCode": "NF",
  "name": "Norfolk Island",
  "phonecode": "672"
 },
 {
  "isoCode": "MP",
  "name": "Northern Mariana Islands",
  "phonecode": "+1-670"
 },
 {
  "isoCode": "NO",
  "name": "Norway",
  "phonecode": "47"
 },
 {
  "isoCode": "OM",
  "name": "Oman",
  "phonecode": "968"
 },
 {
  "isoCode": "PK",
  "name": "Pakistan",
  "phonecode": "92"
 },
 {
  "isoCode": "PW",
  "name": "Palau",
  "phonecode": "680"
 },
 {
  "isoCode": "PS",
  "name": "Palestinian Territory Occupied",
  "phonecode": "970"
 },
 {
  "isoCode": "PA",
  "name": "Panama",
  "phonecode": "507"
 },
 {
  "isoCode": "PG",
  "name": "Papua new Guinea",
  "phonecode": "675"
 },
 {
  "isoCode": "PY",
  "name": "Paraguay",
  "phonecode": "595"
 },
 {
  "isoCode": "PE",
  "name": "Peru",
  "phonecode": "51"
 },
 {
  "isoCode": "PH",
  "name": "Philippines",
  "phonecode": "63"
 },
 {
  "isoCode": "PN",
  "name": "Pitcairn Island",
  "phonecode": "870"
 },
 {
  "isoCode": "PL",
  "name": "Poland",
  "phonecode": "48"
 },
 {
  "isoCode": "PT",
  "name": "Portugal",
  "phonecode": "351"
 },
 {
  "isoCode": "PR",
  "name": "Puerto Rico",
  "phonecode": "+1-787 and 1-939"
 },
 {
  "isoCode": "QA",
  "name": "Qatar",
  "phonecode": "974"
 },
 {
  "isoCode": "RE",
  "name": "Reunion",
  "phonecode": "262"
 },
 {
  "isoCode": "RO",
  "name": "Romania",
  "phonecode": "40"
 },
 {
  "isoCode": "RU",
  "name": "Russia",
  "phonecode": "7"
 },
 {
  "isoCode": "RW",
  "name": "Rwanda",
  "phonecode": "250"
 },
 {
  "isoCode": "SH",
  "name": "Saint Helena",
  "phonecode": "290"
 },
 {
  "isoCode": "KN",
  "name": "Saint Kitts And Nevis",
  "phonecode": "+1-869"
 },
 {
  "isoCode": "LC",
  "name": "Saint Lucia",
  "phonecode": "+1-758"
 },
 {
  "isoCode": "PM",
  "name": "Saint Pierre and Miquelon",
  "phonecode": "508"
 },
 {
  "isoCode": "VC",
  "name": "Saint Vincent And The Grenadines",
  "phonecode": "+1-784"
 },
 {
  "isoCode": "BL",
  "name": "Saint-Barthelemy",
  "phonecode": "590"
 },
 {
  "isoCode": "MF",
  "name": "Saint-Martin (French part)",
  "phonecode": "590"
 },
 {
  "isoCode": "WS",
  "name": "Samoa",
  "phonecode": "685"
 },
 {
  "isoCode": "SM",
  "name": "San Marino",
  "phonecode": "378"
 },
 {
  "isoCode": "ST",
  "name": "Sao Tome and Principe",
  "phonecode": "239"
 },
 {
  "isoCode": "SA",
  "name": "Saudi Arabia",
  "phonecode": "966"
 },
 {
  "isoCode": "SN",
  "name": "Senegal",
  "phonecode": "221"
 },
 {
  "isoCode": "RS",
  "name": "Serbia",
  "phonecode": "381"
 },
 {
  "isoCode": "SC",
  "name": "Seychelles",
  "phonecode": "248"
 },
 {
  "isoCode": "SL",
  "name": "Sierra Leone",
  "phonecode": "232"
 },
 {
  "isoCode": "SG",
  "name": "Singapore",
  "phonecode": "65"
 },
 {
  "isoCode": "SK",
  "name": "Slovakia",
  "phonecode": "421"
 },
 {
  "isoCode": "SI",
  "name": "Slovenia",
  "phonecode": "386"
 },
 {
  "isoCode": "SB",
  "name": "Solomon Islands",
  "phonecode": "677"
 },
 {
  "isoCode": "SO",
  "name": "Somalia",
  "phonecode": "252"
 },
 {
  "isoCode": "ZA",
  "name": "South Africa",
  "phonecode": "27"
 },
 {
  "isoCode": "GS",
  "name": "South Georgia",
  "phonecode": "500"
 },
 {
  "isoCode": "SS",
  "name": "South Sudan",
  "phonecode": "211"
 },
 {
  "isoCode": "ES",
  "name": "Spain",
  "phonecode": "34"
 },
 {
  "isoCode": "LK",
  "name": "Sri Lanka",
  "phonecode": "94"
 },
 {
  "isoCode": "SD",
  "name": "Sudan",
  "phonecode": "249"
 },
 {
  "isoCode": "SR",
  "name": "Suriname",
  "phonecode": "597"
 },
 {
  "isoCode": "SJ",
  "name": "Svalbard And Jan Mayen Islands",
  "phonecode": "47"
 },
 {
  "isoCode": "SZ",
  "name": "Swaziland",
  "phonecode": "268"
 },
 {
  "isoCode": "SE",
  "name": "Sweden",
  "phonecode": "46"
 },
 {
  "isoCode": "CH",
  "name": "Switzerland",
  "phonecode": "41"
 },
 {
  "isoCode": "SY",
  "name": "Syria",
  "phonecode": "963"
 },
 {
  "isoCode": "TW",
  "name": "Taiwan",
  "phonecode": "886"
 },
 {
  "isoCode": "TJ",
  "name": "Tajikistan",
  "phonecode": "992"
 },
 {
  "isoCode": "TZ",
  "name": "Tanzania",
  "phonecode": "255"
 },
 {
  "isoCode": "TH",
  "name": "Thailand",
  "phonecode": "66"
 },
 {
  "isoCode": "TG",
  "name": "Togo",
  "phonecode": "228"
 },
 {
  "isoCode": "TK",
  "name": "Tokelau",
  "phonecode": "690"
 },
 {
  "isoCode": "TO",
  "name": "Tonga",
  "phonecode": "676"
 },
 {
  "isoCode": "TT",
  "name": "Trinidad And Tobago",
  "phonecode": "+1-868"
 },
 {
  "isoCode": "TN",
  "name": "Tunisia",
  "phonecode": "216"
 },
 {
  "isoCode": "TR",
  "name": "Turkey",
  "phonecode": "90"
 },
 {
  "isoCode": "TM",
  "name": "Turkmenistan",
  "phonecode": "993"
 },
 {
  "isoCode": "TC",
  "name": "Turks And Caicos Islands",
  "phonecode": "+1-649"
 },
 {
  "isoCode": "TV",
  "name": "Tuvalu",
  "phonecode": "688"
 },
 {
  "isoCode": "UG",
  "name": "Uganda",
  "phonecode": "256"
 },
 {
  "isoCode": "UA",
  "name": "Ukraine",
  "phonecode": "380"
 },
 {
  "isoCode": "AE",
  "name": "United Arab Emirates",
  "phonecode": "971"
 },
 {
  "isoCode": "GB",
  "name": "United Kingdom",
  "phonecode": "44"
 },
 {
  "isoCode": "US",
  "name": "United States",
  "phonecode": "1"
 },
 {
  "isoCode": "UM",
  "name": "United States Minor Outlying Islands",
  "phonecode": "1"
 },
 {
  "isoCode": "UY",
  "name": "Uruguay",
  "phonecode": "598"
 },
 {
  "isoCode": "UZ",
  "name": "Uzbekistan",
  "phonecode": "998"
 },
 {
  "isoCode": "VU",
  "name": "Vanuatu",
  "phonecode": "678"
 },
 {
  "isoCode": "VA",
  "name": "Vatican City State (Holy See)",
  "phonecode": "379"
 },
 {
  "isoCode": "VE",
  "name": "Venezuela",
  "phonecode": "58"
 },
 {
  "isoCode": "VN",
  "name": "Vietnam",
  "phonecode": "84"
 },
 {
  "isoCode": "VG",
  "name": "Virgin Islands (British)",
  "phonecode": "+1-284"
 },
 {
  "isoCode": "VI",
  "name": "Virgin Islands (US)",
  "phonecode": "+1-340"
 },
 {
  "isoCode": "WF",
  "name": "Wallis And Futuna Islands",
  "phonecode": "681"
 },
 {
  "isoCode": "EH",
  "name": "Western Sahara",
  "phonecode": "212"
 },
 {
  "isoCode": "YE",
  "name": "Yemen",
  "phonecode": "967"
 },
 {
  "isoCode": "ZM",
  "name": "Zambia",
  "phonecode": "260"
 },
 {
  "isoCode": "ZW",
  "name": "Zimbabwe",
  "phonecode": "263"
 },
 {
  "isoCode": "XK",
  "name": "Kosovo",
  "phonecode": "383"
 },
 {
  "isoCode": "CW",
  "name": "Curaçao",
  "phonecode": "599"
 },
 {
  "isoCode": "SX",
  "name": "Sint Maarten (Dutch part)",
  "phonecode": "1721"
 }
];
