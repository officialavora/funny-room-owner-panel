// Detached, source-only mirror builder; no deploy/DNS/credentials. Run on exact Owner repo clone.
// node prepare-branded-public-mirror.mjs /path/to/owner-repo /new/output/path preview|brand <exact-reviewed-source-commit>
import {execFileSync} from 'node:child_process';import {createHash} from 'node:crypto';import {mkdir,writeFile,lstat} from 'node:fs/promises';import {resolve,dirname,join} from 'node:path';
const SOURCE_PARENT='7d9ef27d429284de1d16fac4399f89c2633ad4ef';
const LEGACY='https://officialavora.github.io',BRAND='https://funnyroom.aquazal.com',PREVIEW='https://funnyroom-public-preview.pages.dev',PATH='/funny-room-owner-panel/download/';
const manifest=[
  {
    "path": "apple-touch-icon.png",
    "sha": "6e0d4cfcdd4de0054f9c99bf4e7bca9958b6a293",
    "size": 38640
  },
  {
    "path": "download/agency-reward-current.mjs",
    "sha": "03ef3eccc03b9dafc077f6a1876f4e3e39e78e85",
    "size": 81172
  },
  {
    "path": "download/all-policy-short.mjs",
    "sha": "4e5c481390c2451ffda955f96a3991d9f50ce23c",
    "size": 1580
  },
  {
    "path": "download/app.js",
    "sha": "94ef173d64865b9d90f88401daed1bbd680e014c",
    "size": 1942
  },
  {
    "path": "download/approved-reward-plan-labels.mjs",
    "sha": "b9fa9e6ea77e0bb8a5d2f6a1f6a3fc23e7a515e8",
    "size": 45859
  },
  {
    "path": "download/approved-reward-plans-public.mjs",
    "sha": "5cbeb67dddfcc005689732fd073a11e8ad094591",
    "size": 16210
  },
  {
    "path": "download/assets/funny-room-page-qr.png",
    "sha": "cf3932b58e618ea858c4224ee640b885fcd01f19",
    "size": 26168
  },
  {
    "path": "download/assets/google-play-badge-en.png",
    "sha": "131f3acaa252a863c3b694d0f522ea750aebd81c",
    "size": 4904
  },
  {
    "path": "download/assets/svip-preview/ai142_svip_10_badge-8ecc0d07dfdb-preview.webp",
    "sha": "002cdc44f8d0ef4859feaa43cff79f329c76fbe4",
    "size": 18074
  },
  {
    "path": "download/assets/svip-preview/ai142_svip_10_medal-a90bcd0f6d8d-preview.webp",
    "sha": "c0ca221bd0cf22977c437abc4ad93b357460e802",
    "size": 16090
  },
  {
    "path": "download/assets/svip-preview/ai142_svip_1_badge-9944471047cd-preview.webp",
    "sha": "759b275c7c3288d35b862e0d1301b2c7b7c5fb9f",
    "size": 18658
  },
  {
    "path": "download/assets/svip-preview/ai142_svip_1_entry-8accbbc1b724-preview.mp4",
    "sha": "4944ad6e83f898df824571f422a2a56ee512e1b0",
    "size": 57772
  },
  {
    "path": "download/assets/svip-preview/ai142_svip_1_frame-0e3db0a8a321-preview.mp4",
    "sha": "3008103d3c46c5799f6505f093e2d929df7daca9",
    "size": 110164
  },
  {
    "path": "download/assets/svip-preview/ai142_svip_1_medal-2c0797613858-preview.webp",
    "sha": "d73fdf9ae3a6d2597ed79266f944436a06411f6c",
    "size": 14848
  },
  {
    "path": "download/assets/svip-preview/ai142_svip_2_badge-da1fab945067-preview.webp",
    "sha": "25cc69d03a6301a729d08b707b709cb5d7a716be",
    "size": 20146
  },
  {
    "path": "download/assets/svip-preview/ai142_svip_2_entry-49c2dcdc38e6-preview.mp4",
    "sha": "fdb0beb4a65c5ab7d50bb94dc546841040855eac",
    "size": 33784
  },
  {
    "path": "download/assets/svip-preview/ai142_svip_2_frame-de34e084bbfe-preview.mp4",
    "sha": "627eae48662c88d848b6102aa9b6f2d554181ea4",
    "size": 39604
  },
  {
    "path": "download/assets/svip-preview/ai142_svip_2_medal-ad4d9a56dab8-preview.webp",
    "sha": "eb46b99c29c97d8a84455791de7a187a3fde9dbc",
    "size": 13486
  },
  {
    "path": "download/assets/svip-preview/golden_dragon_live_frame-4d89f796bf6c-preview.mp4",
    "sha": "0b3dd5d92b2fd2eb52bc2fb756760d20726f4269",
    "size": 63439
  },
  {
    "path": "download/assets/svip-preview/video_entry_golden_treasure_dragon_454785-d81e5bd84fff-preview.mp4",
    "sha": "5fb6553c791ab9a9ef43c3587ff370263ddc94ff",
    "size": 98470
  },
  {
    "path": "download/combined-role-policy.mjs",
    "sha": "8675cc04dfe17830c132b4b01687314b0a46c517",
    "size": 84794
  },
  {
    "path": "download/core-reward-public.mjs",
    "sha": "8a983efe1da7bbae743b1aae3fdd644692e9750c",
    "size": 184902
  },
  {
    "path": "download/cp-reward-public.mjs",
    "sha": "1c5edb9ac10f640bd03672167e185d3bd2f2f3e0",
    "size": 163660
  },
  {
    "path": "download/data/agency-commission-public.json",
    "sha": "f245eb86d1211c82473eb7dd971d21ed0e2e6958",
    "size": 1964
  },
  {
    "path": "download/data/bd-commission-public-examples.json",
    "sha": "7e732481cb0b866313ca4d433bf7fa3f09090fbe",
    "size": 2429
  },
  {
    "path": "download/data/bd-commission-public.json",
    "sha": "afbf730d1e87ae98a48172be95858f6093820ddc",
    "size": 2069
  },
  {
    "path": "download/data/host-instant-public.json",
    "sha": "fdbc42afd0780fcddcb2cf42ef7aa892ba1e0ab4",
    "size": 1850
  },
  {
    "path": "download/festival-public.mjs",
    "sha": "72b98a294f0ff5a42ed9c68a04a668b9f0c7ba46",
    "size": 35669
  },
  {
    "path": "download/funny-room-icon.png",
    "sha": "2e81f8b6f3ce0423be64b2a3e42b1749c56ad490",
    "size": 529912
  },
  {
    "path": "download/global-role-pay-live.mjs",
    "sha": "452ab86ce6787da7d24bfa5efd5132197da72e08",
    "size": 4992
  },
  {
    "path": "download/host-instant-public.mjs",
    "sha": "a522db09c306ea1bfb943d3caeb1a2c1b8e33878",
    "size": 37433
  },
  {
    "path": "download/index.html",
    "sha": "5efc35a75926d52fe214f36dd55fc0cb9600f87d",
    "size": 48636
  },
  {
    "path": "download/invite/index.html",
    "sha": "931fedf1571c50fe51f80590fe2036f212532827",
    "size": 872
  },
  {
    "path": "download/invite/invite.mjs",
    "sha": "af609a72e3b25e5c3e8dd5d95baced01ba4ec02d",
    "size": 3979
  },
  {
    "path": "download/invite/legacy.mjs",
    "sha": "e701c013bd66438f3e7b874031788e6432029d8c",
    "size": 448
  },
  {
    "path": "download/landing-locale.mjs",
    "sha": "d865bb04906c64d5495aba467ea54519a6c3c3db",
    "size": 960708
  },
  {
    "path": "download/landing.css",
    "sha": "c08e6572b6ad9864e753a3efdac926712dc4ac9a",
    "size": 32835
  },
  {
    "path": "download/legacy-brand-redirect.mjs",
    "sha": "f88dea151f4c2fb17625182c0f6990db3b44a434",
    "size": 5211
  },
  {
    "path": "download/legal-languages.mjs",
    "sha": "fdb64578fe4f74c7715a0ccfb5f699d98f91b68a",
    "size": 124
  },
  {
    "path": "download/lucky-policy-public.mjs",
    "sha": "0e3cd3071e9ba3e2d9b13047f8ff4645e707e408",
    "size": 4577
  },
  {
    "path": "download/monthly-recharge-public.mjs",
    "sha": "f2faf91032f9cf9f004f38b56df0ad685ba57ab1",
    "size": 23424
  },
  {
    "path": "download/optional-contact-contract.mjs",
    "sha": "caa9c8ed76a82fde0f4661244061dfdd7394d1f7",
    "size": 4191
  },
  {
    "path": "download/optional-contact-public.mjs",
    "sha": "d9ceee9260cb5cd6f7d5f43a0f560101ae6385c3",
    "size": 4268
  },
  {
    "path": "download/policies/ar/child-safety/index.html",
    "sha": "e6b3161615ce39da6a1ee1dc721ff751e9560bb8",
    "size": 6534
  },
  {
    "path": "download/policies/ar/community/index.html",
    "sha": "fa2a4e4f5b97de0b06e73c2fcebf69441bb89405",
    "size": 5297
  },
  {
    "path": "download/policies/ar/complaints/index.html",
    "sha": "5afc11f6bd615dede344a23fc79d156cbda438d8",
    "size": 4773
  },
  {
    "path": "download/policies/ar/delete-account/index.html",
    "sha": "2550d06b8105812346bd497a6eaa9aa30a4a0834",
    "size": 6103
  },
  {
    "path": "download/policies/ar/privacy/index.html",
    "sha": "20281c8a705f840082b809b33ba2f9f68af111ec",
    "size": 9780
  },
  {
    "path": "download/policies/ar/terms/index.html",
    "sha": "5cd06ce2cbe33e651dad9cfe85eecb2998ef04d5",
    "size": 6357
  },
  {
    "path": "download/policies/bn/child-safety/index.html",
    "sha": "47636cef29b12285f17e4fb07dc2388fcdcd83ac",
    "size": 10419
  },
  {
    "path": "download/policies/bn/community/index.html",
    "sha": "f007f0784c1d49ef94116ac97e6bf8976fb48e2a",
    "size": 8746
  },
  {
    "path": "download/policies/bn/complaints/index.html",
    "sha": "cedb9a6a43f13bf686c819cb44cce649bfd01579",
    "size": 6750
  },
  {
    "path": "download/policies/bn/delete-account/index.html",
    "sha": "77359fac2d8725cc8dde551274e15685164013c1",
    "size": 10316
  },
  {
    "path": "download/policies/bn/privacy/index.html",
    "sha": "7fb2ece039ac26ff70f3ca7c7ec00c753c55d573",
    "size": 19267
  },
  {
    "path": "download/policies/bn/terms/index.html",
    "sha": "9a7dd6185a9c09769ee1c2de54668e01b9dec6af",
    "size": 11884
  },
  {
    "path": "download/policies/child-safety/index.html",
    "sha": "f6901aa532035cc59636ed4228873fc80b4b17af",
    "size": 6148
  },
  {
    "path": "download/policies/community/index.html",
    "sha": "254707fd8702430dce2fa3568f4d58575e8c10b6",
    "size": 5244
  },
  {
    "path": "download/policies/complaints/index.html",
    "sha": "1786194291a67fba48f71389463d6176801e2072",
    "size": 4574
  },
  {
    "path": "download/policies/delete-account/index.html",
    "sha": "6583125576c6d85bcaf073e1163ea7029bb04240",
    "size": 6056
  },
  {
    "path": "download/policies/es/child-safety/index.html",
    "sha": "4eb00b536c8c6c3a652a5f7da1a2512d1fc805a8",
    "size": 7114
  },
  {
    "path": "download/policies/es/community/index.html",
    "sha": "0f3a3ed71ccc213f675fd968503d434784e3a499",
    "size": 6160
  },
  {
    "path": "download/policies/es/complaints/index.html",
    "sha": "178361fb976c61060dc53391e10d6c9183eb5c07",
    "size": 5129
  },
  {
    "path": "download/policies/es/delete-account/index.html",
    "sha": "e6ce2f223a70103c907c3365245871bb38eab52a",
    "size": 7096
  },
  {
    "path": "download/policies/es/privacy/index.html",
    "sha": "a38346c710d93be272498f74871924bd64edbdb1",
    "size": 11383
  },
  {
    "path": "download/policies/es/terms/index.html",
    "sha": "c92ad26e03da2ef7fce565b43eb8cc2dd8464866",
    "size": 7908
  },
  {
    "path": "download/policies/fr/child-safety/index.html",
    "sha": "aeccb7916bf0a181212623e9a28bc6abc3619133",
    "size": 7204
  },
  {
    "path": "download/policies/fr/community/index.html",
    "sha": "57b4057ebda775765dfb1a15fbc17b8388f12262",
    "size": 6294
  },
  {
    "path": "download/policies/fr/complaints/index.html",
    "sha": "ff602d0d04662615ae72532553042577c086d7a2",
    "size": 5244
  },
  {
    "path": "download/policies/fr/delete-account/index.html",
    "sha": "f93afa4b31b1fcae970cc471845ced3ae2a42f95",
    "size": 7162
  },
  {
    "path": "download/policies/fr/privacy/index.html",
    "sha": "07fd75eee93fe4992204ca5d0eb6b1fab62daf8f",
    "size": 11781
  },
  {
    "path": "download/policies/fr/terms/index.html",
    "sha": "80e67b884ce78aa8dd8eda6f93ee6e4f3c0ca169",
    "size": 8088
  },
  {
    "path": "download/policies/hi/child-safety/index.html",
    "sha": "918ec1e8cc75f542d8f3758f748ccc58faed5922",
    "size": 7490
  },
  {
    "path": "download/policies/hi/community/index.html",
    "sha": "d0940baddc5c931c8aa1164bc35e0f5967452658",
    "size": 5629
  },
  {
    "path": "download/policies/hi/complaints/index.html",
    "sha": "e2ae3d6dcc67a6a4e0c90263a97856ee0cc1ff72",
    "size": 5077
  },
  {
    "path": "download/policies/hi/delete-account/index.html",
    "sha": "53b82e04a86cde52a3ccf4476f74fcd00ac4d923",
    "size": 6697
  },
  {
    "path": "download/policies/hi/privacy/index.html",
    "sha": "1b099a9a53a6387be988b7adf38fdb4a96976a64",
    "size": 12486
  },
  {
    "path": "download/policies/hi/terms/index.html",
    "sha": "862a7a84b9719363991d9db2a6d5824d77be2745",
    "size": 7171
  },
  {
    "path": "download/policies/id/child-safety/index.html",
    "sha": "98b36962dd9421ff8305500940f01efd2bc042b3",
    "size": 6789
  },
  {
    "path": "download/policies/id/community/index.html",
    "sha": "bf2f752c32cfc28a4db7ee8d31a8f241876138b0",
    "size": 5698
  },
  {
    "path": "download/policies/id/complaints/index.html",
    "sha": "73b0b765aa116d1c57b26baed7d474718ebeea94",
    "size": 4895
  },
  {
    "path": "download/policies/id/delete-account/index.html",
    "sha": "358996ea0a9d821ac0f369c420f6d1bc8915ac3e",
    "size": 6621
  },
  {
    "path": "download/policies/id/privacy/index.html",
    "sha": "77be9b7a276cf9070f26fa5f1d4723a0d9ebc559",
    "size": 10279
  },
  {
    "path": "download/policies/id/terms/index.html",
    "sha": "18f477b23dbc3e0d03459d8d50a181a6c711b624",
    "size": 7278
  },
  {
    "path": "download/policies/ja/child-safety/index.html",
    "sha": "eea76a543d8452b0095d39871a406f92d22c34da",
    "size": 7333
  },
  {
    "path": "download/policies/ja/community/index.html",
    "sha": "a19b477ec2a9241e8c65734357c0fa6916b4a8b0",
    "size": 6373
  },
  {
    "path": "download/policies/ja/complaints/index.html",
    "sha": "22ea0dd7aa71c71fe5063460709a58002a076887",
    "size": 5300
  },
  {
    "path": "download/policies/ja/delete-account/index.html",
    "sha": "1fa24148759ac955eca0920af8a657a1d7ec6f6e",
    "size": 7332
  },
  {
    "path": "download/policies/ja/privacy/index.html",
    "sha": "3f1de2c0553e0009ae83d1ee091a6fbcf108d84d",
    "size": 12282
  },
  {
    "path": "download/policies/ja/terms/index.html",
    "sha": "858cfdbc305ff246c79df2be226eb8e1eb7a5587",
    "size": 8154
  },
  {
    "path": "download/policies/privacy/index.html",
    "sha": "d9b6ed1e402abb7953d572f9ce4952d8eb242480",
    "size": 9502
  },
  {
    "path": "download/policies/pt/child-safety/index.html",
    "sha": "23ebf232a0155b3eeb6745eb51b48fc02957dad9",
    "size": 6824
  },
  {
    "path": "download/policies/pt/community/index.html",
    "sha": "28a12ef3b84e41186a970be036f6935ebdc7b012",
    "size": 5905
  },
  {
    "path": "download/policies/pt/complaints/index.html",
    "sha": "441af002d3301fd4ff015f596677ba429c387eb8",
    "size": 4996
  },
  {
    "path": "download/policies/pt/delete-account/index.html",
    "sha": "dfa87a3158d7fa4f4fa5f915b8a7e3ded59d7354",
    "size": 6855
  },
  {
    "path": "download/policies/pt/privacy/index.html",
    "sha": "59703958f5765f4071c50f359119a1f12bd7640b",
    "size": 11030
  },
  {
    "path": "download/policies/pt/terms/index.html",
    "sha": "09d3c88e53c150a5bd71c4cb5f549b840c1a003c",
    "size": 7545
  },
  {
    "path": "download/policies/ru/child-safety/index.html",
    "sha": "de0643d5b461061751a5695f20c3066abe94fad8",
    "size": 9474
  },
  {
    "path": "download/policies/ru/community/index.html",
    "sha": "4d1ec63d4a5d87a6a522853b9d122acaef85f2dc",
    "size": 7818
  },
  {
    "path": "download/policies/ru/complaints/index.html",
    "sha": "8d3eaec1b5e3d824bb4f7bd414a6b81ea6857a4b",
    "size": 6256
  },
  {
    "path": "download/policies/ru/delete-account/index.html",
    "sha": "a9f37d7c45797e0ea9e785a7a5e55ee851d6bec9",
    "size": 9055
  },
  {
    "path": "download/policies/ru/privacy/index.html",
    "sha": "e154be759ca456919de3fe19ebe73713a943201f",
    "size": 16028
  },
  {
    "path": "download/policies/ru/terms/index.html",
    "sha": "d70711fdc7896a6619692ddda098726574db2969",
    "size": 10675
  },
  {
    "path": "download/policies/terms/index.html",
    "sha": "2cbc8e23b129f125531fff5bf140f7ae78d6cb83",
    "size": 6686
  },
  {
    "path": "download/policies/tr/child-safety/index.html",
    "sha": "4ab34b1381bcee32827439ca570bfd370abcebd3",
    "size": 6947
  },
  {
    "path": "download/policies/tr/community/index.html",
    "sha": "3cbfac0827efd66c07b0bc622c16afe252c1fd15",
    "size": 5948
  },
  {
    "path": "download/policies/tr/complaints/index.html",
    "sha": "67597a6e23224b82b7b1b3d907d48f87bbd6796b",
    "size": 4982
  },
  {
    "path": "download/policies/tr/delete-account/index.html",
    "sha": "bc30747ee21790bc89cc628c1f0c8f7bbba2f39d",
    "size": 6654
  },
  {
    "path": "download/policies/tr/privacy/index.html",
    "sha": "d78d4b515528fe9fd1c67f2163a3c312ce15b543",
    "size": 10529
  },
  {
    "path": "download/policies/tr/terms/index.html",
    "sha": "ab418d659149b4fbae8901b0b5961799ef3b4601",
    "size": 7561
  },
  {
    "path": "download/policies/ur/child-safety/index.html",
    "sha": "9dfc0036c588338fdfc229e265150904919ac92b",
    "size": 8082
  },
  {
    "path": "download/policies/ur/community/index.html",
    "sha": "23faa1b8a52a19e22d3f40cc497fe4a89c7fc741",
    "size": 6933
  },
  {
    "path": "download/policies/ur/complaints/index.html",
    "sha": "1351dacfc4fb48697c7c2235b004394860854118",
    "size": 5649
  },
  {
    "path": "download/policies/ur/delete-account/index.html",
    "sha": "a05cf37250fe5cab606e3e9441332cb0837cb141",
    "size": 7985
  },
  {
    "path": "download/policies/ur/privacy/index.html",
    "sha": "7af1a163675a999a5350fd2a05bc112ca961c749",
    "size": 14454
  },
  {
    "path": "download/policies/ur/terms/index.html",
    "sha": "c6e134d81e1bc3d5995c31b78564f2fc7f42121c",
    "size": 9373
  },
  {
    "path": "download/policies/zh/child-safety/index.html",
    "sha": "459b10ce521d4a788999e34e482ffc1120cdfa4f",
    "size": 6042
  },
  {
    "path": "download/policies/zh/community/index.html",
    "sha": "f3afff57d39f8d108bbc54e3fabc91ab9bc8421a",
    "size": 5282
  },
  {
    "path": "download/policies/zh/complaints/index.html",
    "sha": "aa0030274088fa1d2667e45a2848a18e6f0bb2f4",
    "size": 4654
  },
  {
    "path": "download/policies/zh/delete-account/index.html",
    "sha": "9b919c7582eafe13f369cfe9bf24ef433401d68c",
    "size": 5912
  },
  {
    "path": "download/policies/zh/privacy/index.html",
    "sha": "594ee0bcaae22e86a827f974af01b92ba4de6eb4",
    "size": 9142
  },
  {
    "path": "download/policies/zh/terms/index.html",
    "sha": "571a152852c290a5cd498eea41343a3438b6d911",
    "size": 6436
  },
  {
    "path": "download/policy-hub.mjs",
    "sha": "03e539608edd8cde79f30325ef23884ad3c3670c",
    "size": 11812
  },
  {
    "path": "download/public-site-visibility-bootstrap.mjs",
    "sha": "8611177cf099a9472c3ecbee62e56dd867664bb3",
    "size": 730
  },
  {
    "path": "download/public-site-visibility.css",
    "sha": "952b9611b1ee344003d32fcba145317814605157",
    "size": 285
  },
  {
    "path": "download/public-site-visibility.mjs",
    "sha": "5b6568c6ef19cae6b308f6e348e9b5eb9f18801f",
    "size": 6295
  },
  {
    "path": "download/rank-publication-contract.mjs",
    "sha": "50a03e9f6a59acaef0ef41539f1a60240e22ea3d",
    "size": 1783
  },
  {
    "path": "download/rank-publication-public.mjs",
    "sha": "f9fc106448863f5526ae5560077116f6735e9746",
    "size": 4634
  },
  {
    "path": "download/rank-reward-window-public.mjs",
    "sha": "e5e9692becdfb9d648b098db7e21a803ba2f61fb",
    "size": 34571
  },
  {
    "path": "download/ranking-labels.mjs",
    "sha": "bcba848b00236c7bda49195c267af21ffacd8019",
    "size": 23524
  },
  {
    "path": "download/role-pay-public.mjs",
    "sha": "91c82854f03bbf01a8a17dca3573dbef236ad1de",
    "size": 90980
  },
  {
    "path": "download/room-family-public.mjs",
    "sha": "c4b31e7fa7ce9d0f247b093e01c5043aa08cc3cd",
    "size": 92625
  },
  {
    "path": "download/sender-cashback-public.mjs",
    "sha": "5836a7ecfa3aff03f2191951f6e955f185d8cbd3",
    "size": 119307
  },
  {
    "path": "download/styles.css",
    "sha": "06c49d4bc87c18da53efdcf9b0812b4ffea05ae1",
    "size": 3601
  },
  {
    "path": "download/svip-rewards-public.mjs",
    "sha": "eae0c682c01c9214475be85ab903d08f445da869",
    "size": 81553
  },
  {
    "path": "favicon-192.png",
    "sha": "74874db619222d61f391233d340daf4bf5da8679",
    "size": 43166
  },
  {
    "path": "favicon-32.png",
    "sha": "89a0b3a4155382cd2a36c787047204ab765c5da0",
    "size": 2268
  }
];
const patches=[
  {
    "p": "agency-reward-current.mjs",
    "old": "const page=new URL(win.location.href==='about:blank'?doc.baseURI:win.location.href);\n if(page.origin!=='https://officialavora.github.io'||!['/funny-room-owner-panel/download/','/funny-room-owner-panel/download/index.html'].includes(page.pathname)||page.username||page.password||typeof fetcher!=='function')return null;",
    "replacement": "const page=resolvePublicPolicyPage(win,doc);\n if(!page||typeof fetcher!=='function')return null;"
  },
  {
    "p": "lucky-policy-public.mjs",
    "old": "const here=new URL(win.location.href),u=here.protocol==='about:'?new URL(doc.baseURI):here;if(u.origin!=='https://officialavora.github.io'||!['/funny-room-owner-panel/download/','/funny-room-owner-panel/download/index.html'].includes(u.pathname)||u.username||u.password)return null;",
    "replacement": "const u=resolvePublicPolicyPage(win,doc);if(!u)return null;"
  },
  {
    "p": "sender-cashback-public.mjs",
    "old": "const current=new URL(win.location.href);const page=current.protocol==='about:'?new URL(doc.baseURI):current;if(page.origin!==PUBLIC_ORIGIN||![PATH,PATH+'index.html'].includes(page.pathname)||page.username||page.password)return null;",
    "replacement": "const page=resolvePublicPolicyPage(win,doc);if(!page)return null;"
  },
  {
    "p": "svip-rewards-public.mjs",
    "old": "const current=new URL(win.location.href),page=current.protocol==='about:'?new URL(doc.baseURI):current;if(page.origin!==ORIGIN||![PATH,PATH+'index.html'].includes(page.pathname)||page.username||page.password)return null;",
    "replacement": "const page=resolvePublicPolicyPage(win,doc);if(!page)return null;"
  },
  {
    "p": "rank-reward-window-public.mjs",
    "old": "const here=new URL(win.location.href),page=here.protocol==='about:'?new URL(doc.baseURI):here;if(page.origin!==PUBLIC_ORIGIN||![PATH,PATH+'index.html'].includes(page.pathname)||page.username||page.password)return null;",
    "replacement": "const page=resolvePublicPolicyPage(win,doc);if(!page)return null;"
  },
  {
    "p": "room-family-public.mjs",
    "old": "const p=new URL(win.location.href==='about:blank'?doc.baseURI:win.location.href);if(p.origin!=='https://officialavora.github.io'||!['/funny-room-owner-panel/download/','/funny-room-owner-panel/download/index.html'].includes(p.pathname)||p.username||p.password)return null;",
    "replacement": "const p=resolvePublicPolicyPage(win,doc);if(!p)return null;"
  },
  {
    "p": "cp-reward-public.mjs",
    "old": "const u=new URL(win.location.href),page=u.protocol==='about:'?new URL(doc.baseURI):u;if(page.origin!==ORIGIN||![PATH,PATH+'index.html'].includes(page.pathname)||page.username||page.password)return null;",
    "replacement": "const page=resolvePublicPolicyPage(win,doc);if(!page)return null;"
  },
  {
    "p": "approved-reward-plans-public.mjs",
    "old": "const u=new URL(win.location.href);if(u.origin!==ORIGIN||![PATH,PATH+'index.html'].includes(u.pathname)||u.username||u.password)return null;",
    "replacement": "const u=resolvePublicPolicyPage(win,doc);if(!u)return null;"
  },
  {
    "p": "rank-publication-public.mjs",
    "old": "const u=new URL(win.location.href);if(u.origin!=='https://officialavora.github.io'||!['/funny-room-owner-panel/download/','/funny-room-owner-panel/download/index.html'].includes(u.pathname))return null;",
    "replacement": "const u=resolvePublicPolicyPage(win,win.document);if(!u)return null;"
  },
  {
    "p": "monthly-recharge-public.mjs",
    "old": "try{page=new URL(win.location.href);}catch{return null;}\n if(page.origin!==PUBLIC_ORIGIN||!PUBLIC_PATHS.has(page.pathname)||page.username||page.password)return null;",
    "replacement": "page=resolvePublicPolicyPage(win,win.document);if(!page)return null;"
  },
  {
    "p": "core-reward-public.mjs",
    "old": "const u=new URL(win.location.href);if(u.origin!=='https://officialavora.github.io'||!['/funny-room-owner-panel/download/','/funny-room-owner-panel/download/index.html'].includes(u.pathname)||u.username||u.password||typeof fetcher!=='function')return null;",
    "replacement": "const u=resolvePublicPolicyPage(win,doc);if(!u||typeof fetcher!=='function')return null;"
  },
  {
    "p": "global-role-pay-live.mjs",
    "old": "const here=new URL(win.location.href),page=here.protocol==='about:'?new URL(win.document?.baseURI):here;if(page.origin!=='https://officialavora.github.io'||!['/funny-room-owner-panel/download/','/funny-room-owner-panel/download/index.html'].includes(page.pathname)||page.username||page.password||typeof fetcher!=='function')return null;",
    "replacement": "const page=resolvePublicPolicyPage(win,win.document);if(!page||typeof fetcher!=='function')return null;"
  },
  {
    "p": "role-pay-public.mjs",
    "old": "const url=new URL(ROLE_PAY_PATHS[role],win.location.href);\n if(url.origin!==win.location.origin||url.protocol!=='https:'||url.username||url.password)return null;",
    "replacement": "const page=resolvePublicPolicyPage(win,win.document);if(!page)return null;\n const url=new URL(ROLE_PAY_PATHS[role],page.href);\n if(url.origin!==page.origin||url.protocol!=='https:'||url.username||url.password)return null;"
  },
  {
    "p": "host-instant-public.mjs",
    "old": "const href=new URL(HOST_INSTANT_PUBLIC_PATH,win.location.href);\n if(href.origin!==win.location.origin||href.protocol!=='https:'||href.username||href.password)return null;",
    "replacement": "const page=resolvePublicPolicyPage(win,win.document);if(!page)return null;\n const href=new URL(HOST_INSTANT_PUBLIC_PATH,page.href);\n if(href.origin!==page.origin||href.protocol!=='https:'||href.username||href.password)return null;"
  }
];
const helper="export const LEGACY_ORIGIN='https://officialavora.github.io';\nexport const DIRECTORY_PATH='/funny-room-owner-panel/download/';\nexport const BRAND_ORIGIN='https://funnyroom.aquazal.com';\nexport const BRAND_PAGES_ORIGIN='https://funnyroom-aquazal-public.pages.dev';\nexport const PREVIEW_ORIGIN='https://funnyroom-public-preview.pages.dev';\nexport function resolvePublicPolicyPage(win,doc=win?.document,mode='brand'){\n try{\n  const raw=win?.location?.href;if(typeof raw!=='string')return null;\n  const here=new URL(raw),page=here.protocol==='about:'&&here.pathname==='blank'&&!here.search?new URL(doc?.baseURI):here;\n  const allowed=mode==='preview'?[LEGACY_ORIGIN,PREVIEW_ORIGIN]:[LEGACY_ORIGIN,BRAND_ORIGIN,BRAND_PAGES_ORIGIN];\n  return page.protocol==='https:'&&allowed.includes(page.origin)&&[DIRECTORY_PATH,DIRECTORY_PATH+'index.html'].includes(page.pathname)&&!page.username&&!page.password?page:null;\n }catch{return null;}\n}\n";
const [repo,out,mode,COMMIT]=process.argv.slice(2);if(!repo||!out||!['brand','preview'].includes(mode)||!(/^[a-f0-9]{40}$/.test(COMMIT||'')))throw Error('exact repo/output/mode/source-commit required');
const target=resolve(out);try{await lstat(target);throw Error('output already exists');}catch(e){if(e.code!=='ENOENT')throw e;}
const git=(...args)=>execFileSync('git',['-C',repo,...args],{maxBuffer:20*1024*1024});
if(git('rev-parse',COMMIT+'^{commit}').toString().trim()!==COMMIT)throw Error('source commit mismatch');git('merge-base','--is-ancestor',SOURCE_PARENT,COMMIT);
const raw=new Map();for(const f of manifest){const b=git('show',COMMIT+':'+f.path);const sha=createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');if(sha!==f.sha||b.length!==f.size)throw Error('source mismatch '+f.path);raw.set(f.path,b);}
const optionalHtml=raw.get('download/index.html').toString('utf8');if(/mailto:officialavora7@gmail\.com|https:\/\/t\.me\/NRI9400/.test(optionalHtml)||!optionalHtml.includes('optional-contact-public.mjs?v=20261224-optional-contact-v1'))throw Error('optional contact static leakage/cache mismatch');
const deployOrigin=mode==='brand'?BRAND:PREVIEW;
for(const {p,old,replacement} of patches){const k='download/'+p,s=raw.get(k).toString('utf8');if(s.split(old).length!==2)throw Error('guard mismatch '+p);raw.set(k,Buffer.from("import {resolvePublicPolicyPage} from './public-policy-origin.mjs?v=brand-mirror-v1';\n"+s.replace(old,()=>replacement)));}
const boundHelper=helper.replace("mode='brand'","mode='"+mode+"'");raw.set('download/public-policy-origin.mjs',Buffer.from(boundHelper));
for(const [k,b] of raw){if(!k.endsWith('.html'))continue;let s=b.toString('utf8');
 if(mode==='brand')s=s.replaceAll(LEGACY+PATH,BRAND+PATH);
 else{s=s.replaceAll(LEGACY+PATH,PREVIEW+PATH);s=s.replace(/(<link\s+rel="canonical"\s+href=")https:\/\/funnyroom-public-preview\.pages\.dev/g,'$1'+LEGACY);s=s.replace(/<head(?:\s[^>]*)?>/i,m=>m+'<meta name="robots" content="noindex,nofollow">');}
 raw.set(k,Buffer.from(s));}
const files=new Map([...raw].map(([k,b])=>['funny-room-owner-panel/'+k,b]));
// Public root and legacy legal paths retain query/hash and use exact same-origin destination; JS is external for CSP.
const alias=(path,targetPath,defaultHash='')=>{const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Funny Room · Official policies</title><meta name="fr-path" content="'+targetPath+'"><meta name="fr-hash" content="'+defaultHash+'"><script src="/fr-public-redirect.js" defer></script></head><body><a href="'+targetPath+defaultHash+'">Open Funny Room</a></body></html>';if(files.has(path))throw Error('alias collision '+path);files.set(path,Buffer.from(html));};
const shortModule="import {androidInviteInstall} from '/funny-room-owner-panel/download/invite/invite.mjs?v=20261224-room-invite-v1';\nimport {safePublicQuery,safePublicHash,DEFAULT_PUBLIC_REWARDS_HASH} from '/funny-room-owner-panel/download/legacy-brand-redirect.mjs?v=20261224-brand-legacy-v3';\nconst PATH='/funny-room-owner-panel/download/';\nconst SHORT_PATHS=new Set(['/','/app','/app/','/download','/download/','/invite','/invite/','/play','/play/']);\nexport function shortPublicDestination(path,search='',hash=''){\n if(!SHORT_PATHS.has(path)||!safePublicHash(hash))return null;\n const data=safePublicQuery(search);if(!data)return null;\n const inviteOnly=path==='/invite'||path==='/invite/';\n if((inviteOnly||data.invite)&&hash&&hash!=='#invite')return null;\n if(path==='/play'||path==='/play/')return hash?null:androidInviteInstall(data.query);\n return PATH+data.query+((inviteOnly||data.invite)?'#invite':hash||DEFAULT_PUBLIC_REWARDS_HASH);\n}\nif(typeof document!=='undefined'&&document.documentElement?.dataset?.frPublicShort==='true'){\n const destination=shortPublicDestination(location.pathname,location.search,location.hash);\n if(destination)location.replace(destination);\n}\n";
const shortApp="<!doctype html><html lang=\"en\" data-fr-public-short=\"true\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><meta name=\"robots\" content=\"noindex,nofollow\"><title>Funny Room · Get the app</title><script type=\"module\" src=\"/fr-public-short-routes.mjs?v=20261224-default-rewards-v1\"></script></head><body><a href=\"/funny-room-owner-panel/download/#policy-room-rewards\">Open Funny Room</a></body></html>";
const shortPlay="<!doctype html><html lang=\"en\" data-fr-public-short=\"true\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><meta name=\"robots\" content=\"noindex,nofollow\"><title>Funny Room · Google Play</title><script type=\"module\" src=\"/fr-public-short-routes.mjs?v=20261224-default-rewards-v1\"></script></head><body><a href=\"https://play.google.com/store/apps/details?id=com.funnyroomdev.funnyroom\">Open Funny Room</a></body></html>";
files.set('fr-public-short-routes.mjs',Buffer.from(shortModule));files.set('app/index.html',Buffer.from(shortApp));files.set('play/index.html',Buffer.from(shortPlay));
for(const path of ['index.html','download/index.html','invite/index.html'])files.set(path,Buffer.from((path==='invite/index.html'?shortApp.replace('#policy-room-rewards','#invite'):shortApp).replace('Get the app','Official policies')));
for(const x of manifest){if(/^download\/policies\/(?:[a-z]{2,3}\/)?(?:privacy|terms|community|child-safety|delete-account|complaints)\/index\.html$/.test(x.path)){const rel=x.path.slice('download/policies/'.length);alias(rel,PATH+'policies/'+rel.slice(0,-'index.html'.length));}}
files.set('fr-public-redirect.js',Buffer.from("(function(){'use strict';const p=document.querySelector('meta[name=fr-path]')?.content,h=document.querySelector('meta[name=fr-hash]')?.content||'';if(typeof p!=='string'||!p.startsWith('/funny-room-owner-panel/download/')||p.includes('..'))return;if(location.search)return;const hash=location.hash||h;if(hash&&!/^#section-[1-9][0-9]?$/.test(hash))return;location.replace(p+hash);})();"));
files.set('404.html',Buffer.from("<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><meta name=\"robots\" content=\"noindex,nofollow\"><title>Page not found · Funny Room</title></head><body><main><h1>Page not found</h1><p>This page is unavailable.</p><p><a href=\"/\">Open Funny Room</a></p></main></body></html>"));
if(mode==='preview')files.set('_headers',Buffer.from('/*\n  X-Robots-Tag: noindex, nofollow\n'));
await mkdir(target,{recursive:false});for(const [p,b] of files){const dst=join(target,p);await mkdir(dirname(dst),{recursive:true});await writeFile(dst,b);}
console.log(JSON.stringify({source:COMMIT,mode,origin:deployOrigin,publicSourceFiles:manifest.length,patchedLoaders:patches.length,outputFiles:files.size,deploy:false},null,2));
