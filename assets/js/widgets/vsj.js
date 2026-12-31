/* Four figures on one benchmark of the paper, which they hold in common:
     vsj.problem   the benchmark: its input, the network, the predicted z, the
                   solver's program and the decision. A die draws another input
                   or another prediction, and every coordinate of z can be set
     vsj.spaces    the forward pass: z as a point of the prediction space, its
                   solution in the decision space, and the rows F of both in
                   the requirement space, with the slack to each bound; the
                   program can take a regulariser and other rows
     vsj.jacobian  the backward pass in the same spaces: the move the loss asks
                   of the solution, what the prior P, the metric M and the
                   weights w keep of it, and the step that returns to z
     vsj.twice     the same for the rules that solve a second time, SPO+ and
                   Blackbox: the move is the difference of their two solutions
   Every instance has the size of the paper and is solved here: the tour of 40
   capitals by Held and Karp's branch and bound, the matching of 576 cells by
   cheapest alternating paths, the Knapsacks by the simplex method and branch
   and bound, the Portfolios by the active set method, and a program with a
   regulariser by an interior point method. */
(function () {
  "use strict";

  /* The data: figures/vsj_examples.py prints this literal and draws the two
     sprites, of the flags and of the digits. */
  var EXAMPLE = {"countries":[["Colombia",-74.08,4.61],["San Marino",12.45,43.94],["Nicaragua",-86.25,12.13],["Indonesia",106.85,-6.21],["Mauritania",-15.98,18.09],["Slovakia",17.11,48.15],["Peru",-77.03,-12.04],["Palau",134.62,7.5],["Iran",51.42,35.69],["Venezuela",-66.88,10.49],["Norfolk Island",167.97,-29.05],["Pakistan",73.04,33.72],["Grenada",-61.75,12.06],["Puerto Rico",-66.11,18.47],["Niue",-169.92,-19.06],["Bolivia",-65.26,-19.03],["East Timor",125.57,-8.56],["Chile",-70.65,-33.46],["Malaysia",101.69,3.14],["Central African Republic",18.55,4.36],["Kiribati",172.98,1.33],["India",77.22,28.64],["Dominica",-61.39,15.3],["Comoros",43.26,-11.7],["Guinea",-13.68,9.54],["Guernsey",-2.54,49.46],["Solomon Islands",159.95,-9.43],["Philippines",120.98,14.6],["Papua New Guinea",147.18,-9.44],["Cyprus",33.37,35.17],["Uzbekistan",69.22,41.26],["Trinidad and Tobago",-61.52,10.67],["South Korea",126.98,37.57],["Kuwait",47.98,29.37],["Bhutan",89.64,27.47],["Antigua and Barbuda",-61.85,17.12],["Libya",13.19,32.88],["Togo",1.21,6.14],["Lithuania",25.28,54.69],["Canada",-75.7,45.41],["Tanzania",35.74,-6.17],["Serbia",20.47,44.8],["Saint Kitts and Nevis",-62.73,17.29],["Ethiopia",38.75,9.02],["Cape Verde",-23.51,14.93],["Finland",24.94,60.17],["Afghanistan",69.17,34.53],["Malta",14.51,35.9],["Estonia",24.75,59.44],["Samoa",-171.77,-13.83],["Faroe Islands",-6.77,62.01],["Gibraltar",-5.35,36.14],["Botswana",25.91,-24.65],["Honduras",-87.21,14.08],["Northern Mariana Islands",145.75,15.21],["Ivory Coast",-5.28,6.82],["French Polynesia",-149.57,-17.53],["Equatorial Guinea",8.78,3.75],["Maldives",73.51,4.17],["Guam",144.75,13.48],["Burundi",29.36,-3.38],["Ukraine",30.52,50.45],["Fiji",178.44,-18.14],["Lebanon",35.49,33.89],["Brunei",114.95,4.94],["Micronesia",158.16,6.92],["Liechtenstein",9.52,47.14],["Zambia",28.29,-15.41],["Nepal",85.32,27.7],["Mauritius",57.5,-20.16],["Armenia",44.51,40.18],["El Salvador",-89.19,13.69],["Bosnia and Herzegovina",18.36,43.85],["French Guiana",-52.33,4.93],["Saint Lucia",-61.01,14.0],["British Indian Ocean Territory",72.46,7.24],["Australia",149.13,-35.28],["Albania",19.82,41.33],["Slovenia",14.51,46.05],["Oman",58.59,23.61],["Martinique",-61.07,14.61],["Poland",21.01,52.23],["Ireland",-6.25,53.33],["Morocco",-6.83,34.01],["Egypt",31.25,30.06],["Jamaica",-76.79,18.0],["Sweden",18.06,59.33],["Guinea-Bissau",-15.6,11.86],["Turkey",32.85,39.92],["New Caledonia",166.46,-22.28],["Algeria",3.04,36.75],["Saint Vincent and the Grenadines",-61.22,13.16],["Suriname",-55.17,5.87],["Djibouti",43.15,11.59],["Bermuda",-64.78,32.29],["Nauru",-0.54,166.93],["Cocos Islands",96.82,-12.16],["China",116.4,39.91],["Montenegro",19.26,42.44],["Madagascar",47.54,-18.91]],"fknap":{"w":[3.0,4.9,3.4,5.5,5.2,6.5,4.5,6.1,5.8,3.4,3.0,4.9,7.5,3.1,7.8,6.7,6.6,3.9,5.9,6.6,7.5,3.2,3.5,7.8,7.0,4.8,3.7,6.2,7.6,4.0,6.6,3.9,6.6,3.7,8.0,3.2,4.8,6.2,6.1,3.9,3.5,4.5,4.1,6.7,4.7,6.4,7.9,6.5]},"bknap":{"w":[[4.2,7.2,9.0,5.2,6.2,3.6,7.0,2.8,7.5,9.5,7.6,2.5,2.4,9.0,6.8,1.9,8.7,6.1,4.7,8.4,5.6,7.7,3.8,1.2,3.0,7.1,5.5,7.2,6.3,7.1,4.3,3.3,7.1,6.8,1.1,6.4,3.6,9.6,2.3,5.7,4.2,5.9,7.7,8.2,3.3,6.2,7.4,7.0,9.6,6.3,7.1,1.1,2.3,2.9,4.4,3.0,6.3,2.4,5.8,3.0,8.7,1.2,1.3,5.7,2.0,5.6,1.8,8.2,8.1,4.6,2.8,3.8,8.4,2.7,9.5,6.4,9.5,2.1,1.6,1.6,2.4,2.2,9.6,9.1,4.6,6.5,2.2,9.5,1.3,7.5,5.3,1.6,9.8,3.8,2.1,6.5,1.3,4.0,9.6,8.9],[3.2,6.0,8.1,9.9,2.8,5.6,4.7,6.5,1.9,3.2,1.8,7.0,5.1,8.1,7.9,8.2,4.1,1.3,9.2,4.8,9.4,5.4,4.6,8.5,7.9,3.2,2.0,5.1,5.0,2.7,5.0,8.4,9.7,6.7,5.2,5.2,2.2,8.7,3.2,7.3,3.6,9.3,9.1,8.8,4.4,2.3,7.0,8.2,2.5,4.6,6.9,2.2,8.0,1.5,6.5,2.3,8.8,3.4,3.7,5.5,7.4,4.7,10.0,1.7,7.2,7.2,1.7,8.1,7.6,4.1,8.5,8.0,6.8,8.3,3.6,6.4,2.0,4.5,1.3,6.7,5.4,9.5,9.7,9.2,2.8,4.3,6.6,6.8,6.3,3.8,5.8,2.3,4.3,6.0,8.9,9.1,2.5,1.1,9.2,5.3],[2.6,1.9,2.0,4.4,7.4,7.5,8.7,2.7,8.5,2.3,3.1,1.7,9.4,5.9,5.1,6.7,8.8,6.3,1.9,6.4,9.8,7.5,9.5,6.4,4.0,1.6,8.8,9.8,3.4,2.6,4.7,1.4,3.9,6.3,4.3,6.8,5.4,6.7,1.5,5.8,7.6,5.2,3.3,6.7,9.8,2.5,8.2,9.7,1.8,8.3,8.4,3.5,6.3,6.3,8.5,5.9,3.8,7.7,8.9,3.5,3.5,4.1,3.2,6.4,6.7,9.5,7.0,7.7,8.8,5.3,8.4,4.9,4.6,4.4,6.9,7.2,8.2,8.7,8.4,8.5,8.4,4.4,8.7,9.1,5.0,6.6,8.5,2.3,3.5,8.6,4.9,9.2,7.9,7.1,6.6,4.5,2.1,2.9,1.9,5.4],[6.6,9.2,1.7,2.7,6.6,8.8,5.0,6.6,1.5,9.6,1.9,7.9,9.2,8.0,7.7,6.0,5.1,7.4,2.5,2.9,6.2,4.4,1.7,4.3,5.8,1.1,8.5,3.2,2.8,1.8,8.7,8.9,5.5,7.5,1.8,7.4,1.8,1.2,5.0,6.3,1.3,8.4,5.8,6.7,5.0,1.7,5.7,1.6,7.5,8.0,3.8,7.6,3.6,3.9,2.1,8.6,5.5,4.6,1.5,1.1,4.3,6.8,4.4,9.1,9.4,4.7,3.2,4.1,5.2,6.3,8.2,2.8,3.9,2.7,8.6,4.1,3.4,1.7,6.8,9.5,3.6,4.3,7.4,7.3,2.5,4.1,9.7,4.6,7.3,4.5,9.4,3.9,7.3,2.0,2.1,7.1,4.6,9.4,7.6,3.5],[7.1,1.5,1.3,4.5,2.8,3.4,10.0,2.4,2.9,1.2,4.4,2.1,2.9,4.2,1.9,3.2,7.3,1.8,8.2,4.2,5.3,9.1,9.2,5.0,1.8,5.3,2.8,2.1,7.6,8.6,1.3,7.9,8.6,6.4,2.3,9.1,9.2,1.5,4.4,2.1,3.9,9.1,8.2,5.0,6.3,3.3,1.1,8.4,7.8,4.2,3.2,8.8,8.6,7.6,1.5,2.1,2.6,3.3,6.2,2.6,5.2,9.8,4.7,4.9,9.5,1.6,3.1,7.4,6.3,6.8,6.8,7.3,8.3,6.2,2.8,2.0,3.4,2.4,1.3,8.8,7.5,2.2,6.7,7.5,8.4,8.4,3.0,6.8,9.7,1.8,4.1,5.9,8.6,2.0,5.9,2.1,2.7,8.2,3.3,6.7]]},"sport":{"load":[[0.134,-0.048,-0.038,-0.144],[-0.069,-0.199,0.162,0.065],[-0.044,-0.065,-0.121,-0.036],[-0.03,-0.158,0.006,0.085],[-0.073,-0.009,0.046,-0.045],[0.03,-0.033,-0.087,-0.026],[0.039,0.076,-0.077,0.028],[0.064,-0.012,-0.095,-0.023],[-0.102,-0.021,0.07,-0.049],[-0.023,0.083,-0.052,0.113],[0.06,-0.205,-0.013,0.128],[0.224,-0.083,0.041,0.092],[0.063,0.276,-0.146,0.207],[0.136,-0.101,0.027,-0.08],[0.011,0.201,0.154,-0.078],[0.031,-0.013,0.058,-0.172],[0.027,0.181,-0.049,-0.2],[0.101,-0.139,0.022,-0.0],[0.063,0.251,-0.098,0.057],[0.246,0.145,-0.141,-0.078],[0.068,0.056,-0.015,-0.003],[0.032,-0.055,-0.009,-0.007],[-0.011,-0.053,-0.004,-0.115],[0.252,-0.019,-0.092,-0.09],[0.08,0.032,-0.056,-0.078],[-0.052,0.115,0.052,0.029],[-0.064,-0.072,-0.189,-0.028],[-0.108,0.104,-0.105,-0.229],[-0.005,0.105,-0.05,-0.01],[0.119,-0.082,-0.028,0.068],[0.186,0.214,0.152,0.058],[0.062,-0.038,0.104,0.011],[-0.129,0.168,0.029,-0.141],[0.038,-0.147,-0.062,0.012],[0.038,-0.02,0.067,0.241],[0.235,-0.154,0.021,0.162],[0.11,0.011,-0.1,0.041],[-0.046,-0.086,0.044,0.145],[0.025,-0.044,0.044,0.038],[-0.016,-0.098,-0.031,-0.138],[-0.074,-0.063,0.068,-0.043],[-0.072,0.022,0.128,0.212],[-0.02,0.015,-0.094,0.036],[0.165,-0.003,-0.133,0.198],[0.032,0.004,-0.128,0.065],[0.112,-0.034,0.034,-0.047],[0.043,-0.102,-0.123,0.186],[-0.043,0.011,0.08,0.021],[-0.026,-0.077,-0.303,-0.089],[0.068,-0.09,-0.221,0.001]],"own":[0.0104,0.01,0.0139,0.0178,0.0069,0.0115,0.0132,0.0189,0.0103,0.0125,0.0129,0.0113,0.0124,0.0153,0.0175,0.0122,0.0064,0.0192,0.0124,0.0186,0.0113,0.0159,0.0102,0.0113,0.0104,0.0055,0.0197,0.0194,0.008,0.0197,0.0186,0.0186,0.0133,0.0125,0.0193,0.0083,0.0084,0.0056,0.006,0.0167,0.0086,0.0171,0.0162,0.0134,0.0184,0.0112,0.015,0.0127,0.0137,0.0174]}};

  /* The coastlines, from figures/world_land.py. */
  var LAND = [[-67.8,-53.9,-65.0,-54.7,-68.1,-55.6,-73.3,-54.0,-74.7,-52.8,-71.1,-54.1,-69.3,-52.5],[145.4,-40.8,148.3,-40.9,147.6,-42.9,146.0,-43.5,144.7,-41.2],[173.0,-40.9,174.2,-41.3,172.7,-43.4,173.1,-43.9,171.5,-44.2,170.6,-45.9,168.4,-46.6,166.7,-46.2,167.0,-45.1],[174.6,-36.2,176.8,-37.9,178.5,-37.7,176.0,-41.3,175.1,-41.4,174.9,-39.9,173.8,-39.5,174.7,-37.4,172.6,-34.5,174.3,-35.3],[50.1,-13.6,50.4,-15.7,49.7,-15.7,47.1,-24.9,45.4,-25.6,44.0,-25.0,43.4,-21.3,44.4,-20.1,44.4,-16.2,47.7,-14.6,49.2,-12.0],[143.6,-13.8,145.4,-15.0,146.4,-19.0,148.8,-20.4,149.7,-22.3,150.7,-22.4,153.1,-26.1,153.6,-28.1,152.9,-31.6,149.4,-37.8,146.3,-39.0,145.0,-37.9,143.6,-38.8,140.6,-38.0,139.6,-36.1,138.1,-35.6,138.2,-34.4,136.8,-35.3,137.8,-32.9,136.0,-34.9,134.3,-32.6,131.3,-31.5,126.1,-32.2,123.7,-33.9,119.9,-34.0,116.6,-35.0,115.0,-34.2,115.8,-32.2,114.6,-28.5,113.3,-26.1,113.8,-26.5,113.4,-25.6,114.2,-26.3,113.4,-24.4,114.1,-21.8,114.2,-22.5,116.7,-20.7,120.9,-19.7,123.0,-16.4,123.9,-17.1,123.5,-16.6,125.7,-14.2,127.1,-13.8,129.6,-15.0,130.6,-12.5,132.6,-12.1,131.8,-11.3,132.4,-11.1,135.3,-12.2,136.5,-11.9,137.0,-12.4,135.5,-15.0,140.2,-17.7,141.7,-15.0,142.1,-11.0,142.8,-11.2],[108.6,-6.8,110.8,-6.5,115.7,-8.4,110.6,-8.1,105.4,-6.9,106.1,-5.9],[134.1,-1.2,134.4,-2.8,135.5,-3.4,138.3,-1.7,144.6,-3.9,147.6,-6.1,147.2,-7.4,148.7,-9.1,150.8,-10.3,147.9,-10.1,144.7,-7.6,142.6,-9.3,139.1,-8.1,137.6,-8.4,138.7,-7.3,137.9,-5.4,133.7,-3.5,133.0,-4.1,132.0,-2.8,133.7,-2.2,132.2,-2.2,130.5,-0.9,132.4,-0.4],[125.2,1.4,123.7,0.2,120.2,0.2,120.9,-1.4,123.3,-0.6,121.5,-1.9,123.2,-5.3,122.2,-5.3,122.7,-4.5,121.5,-4.6,121.0,-2.6,120.3,-2.9,120.4,-5.5,119.4,-5.4,119.5,-3.5,118.8,-2.8,120.0,0.6,120.9,1.3],[105.8,-5.9,104.7,-5.9,102.6,-4.2,98.6,1.8,95.4,5.0,95.3,5.5,97.5,5.2,103.8,0.1,103.4,-0.7,106.1,-3.1],[117.9,1.8,119.0,0.9,117.8,0.8,116.1,-4.0,114.9,-4.1,113.3,-3.1,110.2,-2.9,109.0,0.4,109.7,2.0,110.4,1.7,113.0,3.1,116.7,6.9,119.2,5.4,117.3,3.2],[126.4,8.4,126.5,7.2,126.2,6.3,125.8,7.3,125.4,6.8,125.4,5.6,124.2,6.2,123.6,7.8,122.8,7.5,122.1,6.9,122.3,8.0,125.5,9.0,125.4,9.8],[81.2,6.2,80.3,6.0,79.9,6.8,80.1,9.8,80.8,9.3,81.8,7.5],[121.3,18.5,122.2,18.5,122.5,17.1,121.7,15.9,121.7,14.3,124.0,13.8,124.1,12.5,123.3,13.0,120.6,13.9,121.0,14.5,120.1,15.0,119.9,16.4,120.3,16.0,120.7,18.5],[-72.6,19.9,-70.0,19.6,-68.3,18.6,-71.0,18.3,-71.4,17.6,-74.5,18.3,-72.3,18.7,-73.4,19.6],[-79.7,22.8,-74.2,20.3,-77.8,19.9,-77.1,20.4,-79.3,21.6,-81.8,22.6,-85.0,21.9,-82.3,23.2],[141.0,37.1,140.3,35.1,137.2,34.6,135.8,33.5,135.1,34.6,131.0,33.9,132.0,33.1,130.7,31.0,129.4,33.3,132.6,35.4,135.7,35.5,136.7,37.3,137.4,36.8,139.4,38.2,140.3,41.2,141.4,41.4,141.9,40.0],[143.9,44.2,145.3,44.4,145.5,43.3,143.2,42.0,141.6,42.7,141.1,41.6,140.0,41.6,139.8,42.6,141.4,43.4,142.0,45.6],[-123.5,48.5,-125.7,48.8,-128.4,50.8,-125.8,50.3],[-56.1,50.7,-56.8,49.8,-56.1,50.2,-53.1,48.7,-53.1,46.7,-54.2,46.8,-54.2,47.8,-55.4,46.9,-56.3,47.6,-59.3,47.6,-57.4,50.7,-55.9,51.6],[143.6,50.7,144.7,49.0,143.2,49.3,142.6,47.9,143.5,46.1,142.7,46.7,142.1,46.0,142.1,49.6,141.6,51.9,141.7,53.3,142.6,53.8,142.2,54.2],[-6.8,52.3,-10.0,51.8,-9.2,52.9,-9.7,53.9,-7.6,55.1,-5.7,54.6],[-3.0,58.6,-4.1,57.6,-2.0,57.7,-3.1,56.0,-2.1,55.9,0.5,52.9,1.7,52.7,1.4,51.3,-5.8,50.2,-3.4,51.4,-5.3,52.0,-4.2,52.3,-4.6,53.5,-3.1,53.4,-2.9,54.0,-4.8,54.8,-5.0,55.8,-5.6,55.3,-6.1,56.8,-5.0,58.6],[-85.2,65.7,-80.1,63.7,-82.5,63.7,-83.1,64.1,-85.5,63.1,-87.2,63.5,-85.9,65.7],[-14.5,66.5,-14.7,65.8,-13.6,65.1,-18.7,63.5,-22.8,64.0,-21.8,64.4,-24.0,64.9,-22.2,65.1,-24.3,65.6,-23.7,66.3,-20.6,65.7],[185.0,66.6,188.1,66.9,190.1,66.0,187.5,65.4,187.0,64.3,183.8,65.4,181.6,65.4,181.3,66.1,180.1,65.9,180.6,65.4,180,65.0,180,69.0,185.1,67.2],[-90.5,69.5,-90.6,68.5,-89.2,69.3,-87.4,67.2,-85.6,68.8,-85.5,69.9,-82.6,69.7,-81.3,69.2,-82.0,68.1,-81.3,67.6,-83.3,66.4,-85.8,66.6,-87.3,64.8,-93.2,62.0,-94.7,58.9,-93.2,58.8,-92.3,57.1,-82.3,55.1,-82.1,53.3,-79.9,51.2,-78.6,52.6,-79.8,54.7,-76.5,56.5,-78.5,58.8,-77.3,59.9,-78.1,62.3,-73.8,62.4,-69.6,61.1,-69.3,59.0,-67.6,58.2,-64.6,60.3,-61.4,57.0,-61.8,56.3,-57.3,54.6,-55.8,53.3,-55.7,52.1,-60.0,50.2,-66.4,50.2,-71.1,46.8,-65.1,49.2,-64.2,48.7,-65.1,48.1,-64.5,46.2,-61.5,45.9,-60.5,47.0,-59.8,45.9,-65.4,43.5,-66.1,43.6,-66.2,44.5,-64.4,45.3,-67.1,45.1,-70.7,43.0,-70.0,41.6,-73.7,40.9,-71.9,40.9,-74.0,40.8,-74.9,38.9,-75.5,39.5,-75.1,38.4,-75.9,37.2,-76.3,39.2,-76.3,38.1,-77.0,38.2,-75.7,35.6,-81.3,31.4,-80.1,26.9,-80.4,25.2,-81.7,25.9,-82.9,29.1,-84.1,30.1,-89.2,30.3,-89.2,29.3,-90.2,29.1,-93.8,29.7,-96.6,28.3,-97.4,27.4,-97.9,22.4,-96.3,19.3,-94.4,18.1,-92.0,18.7,-90.8,19.3,-90.3,21.0,-87.1,21.5,-88.9,15.9,-85.0,16.0,-83.4,15.3,-83.8,11.1,-81.4,8.8,-79.6,9.6,-76.8,8.6,-74.9,11.1,-71.8,12.4,-71.1,12.1,-71.9,11.4,-71.7,9.1,-71.0,9.9,-71.4,11.0,-69.9,12.2,-68.2,10.6,-64.9,10.1,-61.9,10.7,-62.7,10.4,-62.4,9.9,-57.1,6.0,-54.0,5.8,-51.3,4.2,-50.0,1.7,-50.4,-0.1,-48.6,-0.2,-48.6,-1.2,-47.8,-0.6,-44.9,-1.6,-44.6,-2.7,-40.0,-2.9,-35.6,-5.1,-34.7,-7.3,-35.1,-9.0,-38.7,-13.1,-39.3,-17.9,-40.9,-21.9,-42.0,-23.0,-47.6,-24.9,-48.9,-28.7,-53.8,-34.4,-56.2,-34.9,-58.4,-33.9,-56.8,-36.9,-59.2,-38.7,-62.3,-38.8,-62.1,-40.7,-62.7,-41.0,-65.1,-41.1,-65.0,-42.1,-63.5,-42.6,-65.2,-43.5,-65.6,-45.0,-67.3,-45.6,-67.6,-46.3,-65.6,-47.2,-69.1,-50.7,-68.2,-52.3,-70.8,-52.9,-71.4,-53.9,-75.3,-51.6,-75.6,-48.7,-74.1,-46.9,-75.6,-46.6,-74.4,-44.1,-73.2,-44.5,-72.7,-42.4,-73.4,-42.1,-73.7,-43.4,-74.3,-43.2,-73.2,-39.3,-73.6,-37.2,-71.4,-32.4,-70.2,-19.8,-71.5,-17.4,-76.0,-14.6,-79.8,-7.2,-81.2,-6.1,-81.4,-4.7,-79.8,-2.7,-81.0,-2.2,-80.9,-1.1,-77.1,3.8,-78.2,8.3,-79.6,8.9,-80.9,7.2,-85.7,9.9,-85.7,11.1,-87.5,13.3,-91.2,13.9,-94.7,16.2,-96.6,15.7,-103.5,18.3,-105.5,19.9,-106.0,22.8,-109.3,25.6,-109.3,26.4,-112.2,29.0,-113.9,31.6,-114.8,31.8,-114.7,30.2,-109.4,23.4,-110.0,22.8,-112.2,24.7,-112.3,26.0,-115.1,27.7,-114.2,28.6,-115.5,29.6,-117.3,33.0,-120.6,34.6,-124.4,40.3,-123.9,45.5,-124.7,48.2,-123.1,48.0,-122.6,47.1,-122.8,49.0,-127.4,50.8,-127.9,52.3,-129.1,52.8,-134.1,58.1,-147.1,60.9,-148.2,60.7,-148.0,60.0,-151.7,59.2,-150.6,61.3,-154.0,59.4,-153.3,58.9,-154.2,58.1,-158.4,56.0,-164.8,54.4,-157.7,57.6,-157.0,58.9,-162.0,58.7,-161.9,59.6,-163.8,59.8,-166.1,61.5,-164.6,63.1,-160.8,63.8,-161.5,64.4,-160.8,64.8,-165.0,64.4,-168.1,65.7,-164.5,66.6,-161.7,66.1,-166.8,68.4,-161.9,70.3,-156.6,71.4,-136.5,68.9,-129.1,69.8,-128.1,70.5,-125.8,69.5,-124.4,70.2,-124.3,69.4,-121.5,69.8,-115.2,68.9,-113.9,68.4,-115.3,67.9,-109.9,68.0,-108.9,67.4,-107.8,67.9,-108.8,68.3,-108.2,68.7,-106.2,68.8,-101.5,67.6,-98.4,67.8,-98.6,68.4,-97.7,68.6,-96.1,68.2,-96.1,67.3,-94.2,69.1,-96.5,70.1,-96.4,71.2,-95.2,71.9,-92.9,71.3,-91.5,70.2,-92.4,69.7],[-114.2,73.1,-114.7,72.7,-111.1,72.5,-109.9,73.0,-108.2,71.7,-107.7,72.1,-108.4,73.1,-105.4,72.7,-104.5,71.0,-101.1,69.6,-102.7,69.5,-102.4,68.8,-107.1,69.1,-113.3,68.5,-116.1,69.2,-117.3,70.0,-112.4,70.4,-117.9,70.5,-118.4,70.9,-116.1,71.3,-119.4,71.6,-117.9,72.7],[-86.6,73.2,-85.8,72.5,-82.3,73.8,-80.6,72.7,-80.7,72.1,-77.8,72.7,-74.1,71.3,-72.2,71.6,-67.9,70.1,-67.0,69.2,-68.8,68.7,-61.9,66.9,-63.9,65.0,-66.7,66.4,-68.0,66.3,-68.1,65.7,-64.7,63.4,-65.0,62.7,-68.8,63.7,-66.2,61.9,-71.0,62.9,-74.8,64.7,-78.6,64.6,-77.9,65.3,-74.0,65.5,-72.9,67.7,-79.0,70.2,-88.7,70.4,-89.5,70.8,-88.5,71.2,-89.9,71.2,-90.2,72.2,-88.4,73.5,-85.8,73.8],[-100.4,73.8,-97.1,73.5,-98.1,73.0,-96.5,72.6,-96.7,71.7,-98.4,71.3,-102.5,72.5,-100.4,72.7,-101.5,73.4],[-93.2,72.8,-95.4,72.1,-96.0,72.9,-95.5,73.9,-90.5,73.9],[-120.5,71.4,-123.1,70.9,-125.9,71.9,-123.9,73.7,-124.9,74.3,-121.5,74.4,-115.5,73.5,-119.2,72.5],[145.1,75.6,144.3,74.8,139.0,74.6,137.0,75.3,138.8,76.1],[-98.5,76.7,-97.7,76.3,-98.2,75,-100.9,75.1,-100.9,75.6,-102.5,75.6,-102.6,76.3],[-108.2,76.2,-105.9,76.0,-106.3,75.0,-113.7,74.4,-111.8,75.2,-116.3,75.0,-117.7,75.2,-115.4,76.5,-109.1,75.5,-110.5,76.4],[57.5,70.7,53.7,70.8,51.5,72.0,55.9,74.6,55.6,75.1,61.2,76.3,68.9,76.5,58.5,74.3,55.4,72.4,55.6,71.5],[-94.7,77.1,-89.2,75.6,-81.1,75.7,-80.1,75.3,-80.5,74.7,-92.4,74.8,-93.9,76.3,-97.1,76.8],[-116.2,77.6,-117.1,76.5,-122.9,76.1,-119.1,77.5],[107.0,77.0,114.1,75.8,109.4,74.2,123.2,73.0,123.3,73.7,127.0,73.6,128.6,73.0,129.1,72.4,128.5,72.0,131.3,70.8,132.3,71.8,139.9,71.5,139.1,72.4,140.5,72.8,149.5,72.2,153.0,70.8,159.0,70.9,159.7,69.7,160.9,69.4,167.8,69.6,169.6,68.7,170.8,69.0,170.0,69.7,170.5,70.1,178.6,69.4,180,69.0,180,65.0,177.4,64.6,179.5,62.6,173.7,61.7,170.3,59.9,168.9,60.6,163.5,59.9,162.0,58.2,163.2,57.6,163.1,56.2,161.7,55.3,162.1,54.9,160.4,54.3,160.0,53.2,158.5,53.0,156.8,51.0,155.4,55.4,155.9,56.8,163.7,61.1,164.5,62.6,160.1,60.5,159.3,61.8,156.7,61.4,154.2,59.8,155.0,59.1,151.3,58.8,151.3,59.5,149.8,59.7,142.2,59.0,135.1,54.7,138.2,53.8,139.9,54.2,141.4,52.2,140.1,48.4,138.2,46.3,134.9,43.4,133.5,42.8,132.3,43.3,127.5,39.8,129.5,36.8,129.1,35.1,126.5,34.4,126.1,36.7,126.9,36.9,124.7,38.1,125.3,39.6,124.3,39.9,121.1,38.9,122.2,40.4,121.6,40.9,118.0,39.2,117.5,38.7,118.9,37.4,122.4,37.5,122.5,36.9,119.2,34.9,121.9,31.7,121.3,30.7,122.1,29.8,121.7,28.2,118.7,24.5,115.9,22.8,110.8,21.4,110.4,20.3,109.9,20.3,109.9,21.4,108.5,21.7,105.9,19.8,105.7,19.1,108.9,15.3,109.3,13.4,109.2,11.7,105.2,8.6,105.1,9.9,103.5,10.6,102.6,12.2,100.8,12.6,101.0,13.4,100.1,13.4,99.2,9.2,103.0,5.5,104.2,1.3,101.4,2.8,100.1,6.5,98.5,8.4,98.3,7.8,98.8,11.4,97.2,16.9,95.4,15.7,94.2,16.0,94.3,18.2,91.4,22.8,90.5,22.8,90.3,21.8,87.0,21.5,86.5,20.2,82.2,16.6,80.3,15.9,79.9,10.4,77.5,8.0,73.5,16.0,72.6,21.4,70.5,20.9,66.4,25.4,61.5,25.1,57.4,25.7,56.5,27.1,54.7,26.5,51.5,27.9,50.1,30.1,48.0,30.0,50.8,24.8,51.0,26.0,51.6,25.8,51.8,24.0,54.0,24.1,56.4,26.4,56.8,24.2,59.8,22.3,57.8,20.2,57.7,18.9,55.3,17.2,52.4,16.4,52.2,15.6,48.7,14.0,43.5,12.6,42.6,16.8,39.1,21.3,38.5,23.7,34.6,28.1,34.9,29.5,33.9,27.6,32.4,29.9,35.5,23.1,36.9,22.0,37.5,18.6,39.3,15.9,43.3,12.4,42.7,11.7,44.6,10.4,51.1,12.0,50.6,9.2,46.6,2.9,40.3,-2.6,38.7,-5.9,40.5,-10.8,40.8,-14.7,39.5,-16.7,34.8,-19.8,35.5,-24.1,32.6,-25.7,32.2,-28.8,28.2,-32.8,25.8,-33.9,22.6,-33.9,20.1,-34.8,18.4,-34.1,18.2,-31.7,15.2,-27.1,13.9,-21.7,11.6,-16.7,13.7,-10.7,11.9,-5.0,8.8,-1.1,9.4,3.7,8.5,4.8,5.9,4.3,4.3,6.3,-2.0,4.7,-9.0,4.8,-12.4,7.3,-14.8,10.9,-16.6,12.2,-17.6,14.7,-16.5,16.1,-16.1,18.1,-17.0,21.9,-14.4,26.3,-9.6,29.9,-9.3,32.6,-6.9,34.1,-5.9,35.8,-2.2,35.2,1.5,36.6,9.5,37.4,11.1,36.9,10.3,33.8,19.1,30.3,20.1,31.0,20.1,32.2,21.5,32.8,28.9,30.9,31.0,31.6,33.8,31.0,36.0,34.6,36.2,36.7,32.5,36.1,27.6,36.7,26.2,39.5,29.2,41.2,33.5,42.0,38.3,40.9,40.4,41.0,41.7,42.0,36.7,45.2,39.1,47.3,35.0,46.3,36.3,45.1,33.9,44.4,32.5,45.3,33.3,46.1,30.7,46.6,27.7,42.6,28.8,41.1,26.4,40.2,24.9,40.9,23.7,40.7,24.4,40.1,23.9,40.0,22.6,40.3,24.0,37.7,23.1,37.9,23.2,36.4,22.5,36.4,19.4,40.3,19.5,41.7,13.1,45.7,12.3,45.4,12.6,44.1,18.5,40.2,16.9,40.4,17.1,38.9,16.1,38.0,15.4,40.0,8.9,44.4,6.5,43.1,3.1,43.1,3.0,41.9,0.8,41.0,-0.3,39.3,0.1,38.7,-2.1,36.7,-5.4,35.9,-6.5,36.9,-8.9,36.9,-9.4,43.0,-8.0,43.7,-1.9,43.4,-1.4,44.0,-1.2,46.0,-4.5,48.0,-4.6,48.7,-1.6,48.6,-1.9,49.8,-1.0,49.3,1.3,50.1,1.6,50.9,3.8,51.6,4.7,53.1,8.1,53.5,8.8,54.0,8.1,55.5,8.5,57.1,10.6,57.7,10.3,56.9,10.9,56.5,9.7,55.5,10.9,54.0,12.5,54.5,14.1,53.8,17.6,54.9,19.7,54.4,21.3,55.2,21.6,57.4,24.1,57.0,24.4,58.4,23.3,59.2,29.1,60.0,28.1,60.5,22.9,59.8,21.3,60.7,21.5,63.2,25.4,65.1,23.9,66.0,22.2,65.7,21.4,64.4,17.8,62.7,17.1,61.3,18.8,60.1,16.8,58.7,15.9,56.1,12.9,55.4,10.4,59.5,8.4,58.3,5.7,58.6,5.0,62.0,10.5,64.5,14.8,67.8,19.2,69.8,24.5,71.0,28.2,71.2,31.3,70.5,30.0,70.2,31.1,69.6,32.1,69.9,40.3,67.9,41.1,66.8,40.0,66.3,33.2,66.6,34.8,65.9,34.9,64.4,37.0,63.8,36.5,64.8,37.2,65.1,39.6,64.5,40.4,64.8,39.8,65.5,42.1,66.5,43.9,66.1,44.5,66.8,43.5,68.6,46.3,68.3,46.8,67.7,45.6,67.0,46.3,66.7,53.7,68.9,54.5,68.8,53.5,68.2,58.8,68.9,59.9,68.3,61.1,68.9,60.0,69.5,60.6,69.9,68.5,68.1,69.2,68.6,66.9,69.5,66.7,71.0,69.2,72.8,72.6,72.8,71.8,71.4,72.8,70.4,72.6,69.0,73.7,68.4,71.3,66.3,72.4,66.2,75.1,67.8,74.5,68.3,74.9,69.0,73.6,69.6,74.4,70.6,73.1,71.4,74.9,72.1,74.7,72.8,75.7,72.3,75.3,71.3,76.4,71.2,75.9,71.9,77.6,72.3,81.5,71.8,80.5,73.6,86.8,73.9,86.0,74.5,87.2,75.1,100.8,76.4,104.4,77.7],[105.1,78.3,99.4,77.9,102.1,79.3],[18.3,79.7,21.5,79.0,19.0,78.6,17.1,76.8,13.2,78.0,10.4,79.7],[25.4,80.4,27.4,80.1,25.9,79.5,18.5,79.9,17.4,80.3,20.5,80.6],[99.9,78.9,95.0,79.0,91.2,80.3,95.9,81.3,100.2,79.8],[-87.0,79.7,-85.8,79.3,-90.8,78.2,-96.1,79.7,-96.7,80.2,-94.7,81.2,-92.4,81.3],[-68.5,83.1,-61.9,82.4,-67.7,81.5,-65.5,81.5,-71.2,79.8,-76.9,79.3,-75.5,79.2,-76.2,79.0,-75.4,78.5,-79.8,77.2,-77.9,76.8,-80.6,76.2,-89.5,76.5,-87.8,77.2,-88.3,77.9,-85.0,77.5,-88.0,78.4,-85.1,79.3,-86.9,80.3,-81.8,80.5,-87.6,80.5,-91.6,81.9,-79.3,83.1],[-27.1,83.5,-20.8,82.7,-31.4,82.0,-22.9,82.1,-22.1,81.7,-23.2,81.2,-15.8,81.9,-12.2,81.3,-20.0,80.2,-17.7,80.1,-19.7,78.8,-19.7,77.6,-18.5,77.0,-21.7,76.6,-19.8,76.1,-19.6,75.2,-20.7,75.2,-19.4,74.3,-23.6,73.3,-22.3,72.2,-24.8,72.3,-22.1,71.5,-21.8,70.7,-23.5,70.5,-25.5,71.4,-25.2,70.8,-26.4,70.2,-22.3,70.1,-39.8,65.5,-41.2,63.5,-42.8,62.7,-42.4,61.9,-43.4,60.1,-46.3,60.9,-49.2,61.4,-53.7,66.1,-53.3,66.8,-54.0,67.2,-50.9,69.9,-54.7,69.6,-54.4,70.8,-51.4,70.6,-55.8,71.7,-54.7,72.6,-57.3,74.7,-61.3,76.1,-68.5,76.1,-71.4,77.0,-66.8,77.4,-73.2,78.4,-65.7,79.4,-68.0,80.1,-60.3,82.0,-50.4,82.4,-44.5,81.7,-46.8,82.6,-43.4,83.2]];
  var here = document.currentScript ? document.currentScript.src : "", FLAGS = new URL("../../img/widgets/vsj-flags.png", here).href, DIGITS = new URL("../../img/widgets/vsj-digits.png", here).href;

  // ---- algebra

  function dot(a, b) {
    var sum = 0;
    for (var i = 0; i < a.length; i++) sum += a[i] * b[i];
    return sum;
  }
  function plus(a, b) { return a.map(function (x, i) { return x + b[i]; }); }
  function minus(a, b) { return a.map(function (x, i) { return x - b[i]; }); }
  function scaled(a, k) { return a.map(function (x) { return x * k; }); }
  function unit(a) { return scaled(a, 1 / Math.sqrt(dot(a, a))); }
  function filled(n, v) { return Array(n).fill(v); }
  function zeros(n) { return filled(n, 0); }
  function sum(s) { return s.reduce(function (a, b) { return a + b; }, 0); }
  function round(v, digits) { return Math.round(v * Math.pow(10, digits)) / Math.pow(10, digits); }

  /* A seeded stream of numbers in [0, 1), and a normal one from it. */
  function source(seed) {
    return function () {
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function normal(u) { return Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u()); }

  /* A sparse row: its coordinates `at` and the values `v` on them. */
  function sparse(v) {
    var at = [], on = [];
    v.forEach(function (x, i) {
      if (!x) return;
      at.push(i);
      on.push(x);
    });
    return { at: at, v: on };
  }
  function along(row, s) {
    var out = 0;
    for (var k = 0; k < row.at.length; k++) out += row.v[k] * s[row.at[k]];
    return out;
  }
  function spread(row, by, out) { for (var k = 0; k < row.at.length; k++) out[row.at[k]] += row.v[k] * by; }

  /* K D K' + diag(add) for sparse rows K and a diagonal D. Each row of the
     result is kept from its first entry on, so a grid's matrix stays narrow. */
  function columns(K, n) {
    var cols = Array.from({ length: n }, function () { return []; }), from = K.map(function (_, q) { return q; });
    K.forEach(function (row, q) { row.at.forEach(function (i, k) { cols[i].push([q, row.v[k]]); }); });
    cols.forEach(function (c) { c.forEach(function (e) { from[e[0]] = Math.min(from[e[0]], c[0][0]); }); });
    return { cols: cols, from: from };
  }
  function gram(shape, D, add) {
    var from = shape.from, rows = from.map(function (f, q) { return new Float64Array(q - f + 1); });
    shape.cols.forEach(function (c, i) {
      var d = D[i];
      if (d) for (var x = 0; x < c.length; x++) for (var y = 0; y <= x; y++) rows[c[x][0]][c[y][0] - from[c[x][0]]] += c[x][1] * c[y][1] * d;
    });
    rows.forEach(function (row, q) { row[q - from[q]] += add[q]; });
    return { from: from, rows: rows };
  }

  /* The Cholesky factor, in place; a row that depends on those before it
     drops out. solved() then gives C^-1 b. */
  function factor(C) {
    C.rows.forEach(function (row, i) {
      var f = C.from[i], first = row[i - f];
      for (var j = f; j <= i; j++) {
        var other = C.rows[j], g = C.from[j], v = row[j - f];
        for (var k = Math.max(f, g); k < j; k++) v -= row[k - f] * other[k - g];
        row[j - f] = j < i ? v / other[j - g] : v > 1e-12 * first ? Math.sqrt(v) : 1e100;
      }
    });
    return C;
  }
  function solved(L, b) {
    var x = Float64Array.from(b), n = x.length, i, k, row, f;
    for (i = 0; i < n; i++) {
      row = L.rows[i];
      f = L.from[i];
      for (k = f; k < i; k++) x[i] -= row[k - f] * x[k];
      x[i] /= row[i - f];
    }
    for (i = n - 1; i >= 0; i--) {
      row = L.rows[i];
      f = L.from[i];
      x[i] /= row[i - f];
      for (k = f; k < i; k++) x[k] -= row[k - f] * x[i];
    }
    return x;
  }

  /* Solves A x = b for each b of `sides`, by elimination. */
  function linear(A, sides) {
    var n = A.length, m = A.map(function (row, i) { return row.concat(sides.map(function (b) { return b[i]; })); });
    for (var c = 0; c < n; c++) {
      var p = c, r, k, f;
      for (r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
      var swap = m[c];
      m[c] = m[p];
      m[p] = swap;
      if (Math.abs(m[c][c]) < 1e-14) continue;
      for (r = 0; r < n; r++) {
        if (r === c || !(f = m[r][c] / m[c][c])) continue;
        for (k = c; k < n + sides.length; k++) m[r][k] -= f * m[c][k];
      }
    }
    return sides.map(function (_, j) { return m.map(function (row, i) { return Math.abs(row[i]) < 1e-14 ? 0 : row[n + j] / row[i]; }); });
  }

  // ---- solvers

  /* max z . s with W s <= b and 0 <= s <= 1: the simplex method with bounds. */
  function simplex(z, W, b) {
    var m = W.length, n = z.length, basis = [], upper = zeros(n + m), x = b.slice(), B, pass, i, j, r;
    function column(j) { return W.map(function (row, i) { return j < n ? row[j] : +(j - n === i); }); }
    function gain(j) { return j < n ? z[j] : 0; }
    for (i = 0; i < m; i++) basis.push(n + i);
    for (pass = 0; pass < 2000; pass++) {
      B = basis.map(column);  // the rows of the basis matrix's transpose
      var T = B[0].map(function (_, i) { return B.map(function (col) { return col[i]; }); });
      var y = linear(B, [basis.map(gain)])[0], enter = -1, most = 1e-9, d;
      for (j = 0; j < n + m; j++) {
        if (basis.indexOf(j) >= 0) continue;
        d = gain(j) - (j < n ? W.reduce(function (sum, row, i) { return sum + y[i] * row[j]; }, 0) : y[j - n]);
        if ((upper[j] ? -d : d) > most) {
          most = upper[j] ? -d : d;
          enter = j;
        }
      }
      if (enter < 0) break;
      var way = upper[enter] ? -1 : 1, move = linear(T, [column(enter)])[0], step = enter < n ? 1 : Infinity, leave = -1, t;
      for (r = 0; r < m; r++) {
        var rate = -way * move[r], top = basis[r] < n ? 1 : Infinity;
        if (rate < -1e-11) t = x[r] / -rate;
        else if (rate > 1e-11) t = (top - x[r]) / rate;
        else continue;
        if (t < step - 1e-12) {
          step = Math.max(0, t);
          leave = r;
        }
      }
      for (r = 0; r < m; r++) x[r] -= way * move[r] * step;
      if (leave < 0) {
        upper[enter] = 1 - upper[enter];
        continue;
      }
      upper[basis[leave]] = +(basis[leave] < n && x[leave] > 0.5);
      x[leave] = (upper[enter] ? 1 : 0) + way * step;
      basis[leave] = enter;
      upper[enter] = 0;
    }
    var s = upper.slice(0, n);
    basis.forEach(function (j, r) { if (j < n) s[j] = Math.abs(x[r]) < 1e-9 ? 0 : Math.abs(x[r] - 1) < 1e-9 ? 1 : x[r]; });
    s.price = y;  // the multipliers of the rows
    return s;
  }

  /* The shortest tour under an n x n cost matrix (flat): a tour by local
     search, then Held and Karp's branch and bound with 1-trees. */
  function shortestTour(n, cost) {
    var u = source(11), best = Infinity, tour = null, BIG = 1e4;
    function length(t) {
      var sum = 0;
      for (var i = 0; i < n; i++) sum += cost[t[i] * n + t[(i + 1) % n]];
      return sum;
    }
    function improve(t) {
      for (var better = true; better;) {
        better = false;
        for (var i = 0; i < n - 1; i++) {
          for (var j = i + 1; j < n; j++) {
            // reverse t[i+1 .. j]
            var a = t[i], b = t[i + 1], c = t[j], d = t[(j + 1) % n];
            if (a !== d && cost[a * n + c] + cost[b * n + d] < cost[a * n + b] + cost[c * n + d] - 1e-12) {
              t = t.slice(0, i + 1).concat(t.slice(i + 1, j + 1).reverse(), t.slice(j + 1));
              better = true;
            }
          }
        }
        // move one to three cities in a row elsewhere
        for (var size = 1; size <= 3; size++) {
          for (i = 0; i < n; i++) {
            var turned = t.slice(i).concat(t.slice(0, i)), part = turned.slice(0, size), rest = turned.slice(size), m = rest.length;
            var out = cost[rest[m - 1] * n + part[0]] + cost[part[size - 1] * n + rest[0]] - cost[rest[m - 1] * n + rest[0]];
            for (j = 0; j < m - 1; j++) {
              var gap = cost[rest[j] * n + rest[j + 1]], p = part[0], q = part[size - 1];
              var same = cost[rest[j] * n + p] + cost[q * n + rest[j + 1]] - gap, flip = cost[rest[j] * n + q] + cost[p * n + rest[j + 1]] - gap;
              if (Math.min(same, flip) < out - 1e-12) {
                t = rest.slice(0, j + 1).concat(same <= flip ? part : part.slice().reverse(), rest.slice(j + 1));
                better = true;
                break;
              }
            }
          }
        }
      }
      return t;
    }
    for (var trial = 0; trial < 12; trial++) {
      var t = [], i;
      for (i = 0; i < n; i++) t.splice(Math.floor(u() * (t.length + 1)), 0, i);
      t = improve(t);
      if (length(t) < best) {
        best = length(t);
        tour = t;
      }
    }

    /* The least 1-tree with node weights pi, where mark is 1 for an edge
       that is in and -1 for one that is out: its bound, degrees and edges. */
    function oneTree(pi, mark) {
      var near = new Int16Array(n).fill(1), dist = new Float64Array(n), done = new Uint8Array(n), degree = new Int16Array(n), edges = [], total = 0, k, v, w;
      function weight(i, j) { return cost[i * n + j] + pi[i] + pi[j] - BIG * mark[i * n + j]; }
      function add(i, j) {
        edges.push([i, j]);
        degree[i]++;
        degree[j]++;
        total += cost[i * n + j] + pi[i] + pi[j];
      }
      for (v = 2; v < n; v++) dist[v] = weight(1, v);
      done[0] = done[1] = 1;
      for (k = 2; k < n; k++) {
        w = -1;
        for (v = 2; v < n; v++) if (!done[v] && (w < 0 || dist[v] < dist[w])) w = v;
        done[w] = 1;
        add(near[w], w);
        for (v = 2; v < n; v++) {
          if (done[v]) continue;
          var d = weight(w, v);
          if (d < dist[v]) {
            dist[v] = d;
            near[v] = w;
          }
        }
      }
      var ends = [];
      for (v = 1; v < n; v++) ends.push(v);
      ends.sort(function (a, b) { return weight(0, a) - weight(0, b); });
      add(0, ends[0]);
      add(0, ends[1]);
      for (v = 0; v < n; v++) total -= 2 * pi[v];
      return { bound: total, degree: degree, edges: edges };
    }

    /* Follows from the marks: two edges in at a city put its others out, and
       two edges left at a city are both in. False if no tour is left. */
    function settle(mark) {
      for (var again = true; again;) {
        again = false;
        for (var i = 0; i < n; i++) {
          var inside = 0, left = 0, j;
          for (j = 0; j < n; j++) if (j !== i && mark[i * n + j] >= 0) {
            left++;
            inside += mark[i * n + j];
          }
          if (inside > 2 || left < 2) return false;
          if ((inside === 2 && left > 2) || (left === 2 && inside < 2)) {
            for (j = 0; j < n; j++) if (j !== i && mark[i * n + j] === 0) mark[i * n + j] = mark[j * n + i] = inside === 2 ? -1 : 1;
            again = true;
          }
        }
      }
      return true;
    }

    function search(mark, pi, rounds) {
      if (!settle(mark)) return;
      var forced = 0, low = -Infinity, kept = null, weights = pi, rate = 1.5, i;
      for (i = 0; i < n * n; i++) forced += mark[i] > 0;
      for (var round = 0; round < rounds; round++) {
        var tree = oneTree(pi, mark), used = 0, spread = 0;
        tree.edges.forEach(function (e) { used += mark[e[0] * n + e[1]] > 0 ? 1 : mark[e[0] * n + e[1]] < 0 ? -n : 0; });
        if (used < forced / 2) return;
        if (tree.bound > low) {
          low = tree.bound;
          kept = tree;
          weights = pi;
        } else {
          rate *= 0.93;
        }
        if (low >= best - 1e-9) return;
        for (i = 0; i < n; i++) spread += (tree.degree[i] - 2) * (tree.degree[i] - 2);
        if (!spread) {
          // the 1-tree is a tour
          var next = tree.edges.reduce(function (list, e) {
            list[e[0]].push(e[1]);
            list[e[1]].push(e[0]);
            return list;
          }, Array.from({ length: n }, function () { return []; })), order = [0], last = -1, here = 0, to;
          while (order.length < n) {
            to = next[here][0] === last ? next[here][1] : next[here][0];
            last = here;
            here = to;
            order.push(here);
          }
          best = length(order);
          tour = order;
          return;
        }
        var step = (rate * (best - tree.bound)) / spread;
        pi = Float64Array.from(pi, function (p, i) { return p + step * (tree.degree[i] - 2); });
      }
      // branch on an edge of the tree at a city with too many
      var pick = null;
      kept.edges.forEach(function (e) {
        if (mark[e[0] * n + e[1]]) return;
        var over = Math.max(kept.degree[e[0]], kept.degree[e[1]]);
        if (over > 2 && (!pick || over > pick.over || (over === pick.over && cost[e[0] * n + e[1]] > pick.cost))) pick = { e: e, over: over, cost: cost[e[0] * n + e[1]] };
      });
      if (!pick) return;
      [-1, 1].forEach(function (side) {
        var child = Int8Array.from(mark);
        child[pick.e[0] * n + pick.e[1]] = child[pick.e[1] * n + pick.e[0]] = side;
        search(child, weights, 40);
      });
    }
    search(new Int8Array(n * n), new Float64Array(n), 250);
    return tour;
  }

  /* max z . s - (mu / 2) s' S s with s >= 0, and sum s = 1 if `whole`: the
     active set method from the feasible point `s`. Returns s and the
     multiplier nu of the sum. */
  function quadratic(z, S, mu, whole, s) {
    var n = z.length, held = [], nu = 0, i, t;
    s = s.slice();
    for (i = 0; i < n; i++) if (s[i] > 0) held.push(i);
    for (var pass = 0; pass < 400; pass++) {
      t = [];
      nu = 0;
      if (held.length) {
        var A = held.map(function (i) { return held.map(function (j) { return mu * S[i][j]; }); });
        var both = linear(A, [held.map(function (i) { return z[i]; }), held.map(function () { return 1; })]);
        if (whole) nu = (both[0].reduce(function (a, b) { return a + b; }, 0) - 1) / both[1].reduce(function (a, b) { return a + b; }, 0);
        t = both[0].map(function (v, k) { return v - nu * both[1][k]; });
      }
      var share = 1, stop = -1;
      t.forEach(function (v, k) {
        if (v < 0 && s[held[k]] / (s[held[k]] - v) < share) {
          share = s[held[k]] / (s[held[k]] - v);
          stop = k;
        }
      });
      held.forEach(function (i, k) { s[i] += share * (t[k] - s[i]); });
      if (stop >= 0) {
        s[held[stop]] = 0;
        held.splice(stop, 1);
        continue;
      }
      var enter = -1, most = 1e-10;
      for (i = 0; i < n; i++) {
        if (s[i] > 0 || held.indexOf(i) >= 0) continue;
        var pull = z[i] - nu;
        for (var k = 0; k < held.length; k++) pull -= mu * S[i][held[k]] * s[held[k]];
        if (pull > most) {
          most = pull;
          enter = i;
        }
      }
      if (enter < 0) break;
      held.push(enter);
    }
    return { s: s, mu: mu, nu: nu };
  }

  function risk(S, s) {
    var held = [], sum = 0;
    s.forEach(function (x, i) { if (x) held.push(i); });
    held.forEach(function (i) { held.forEach(function (j) { sum += s[i] * S[i][j] * s[j]; }); });
    return sum;
  }

  /* max z . s with s' S s <= gamma, sum s <= 1 and s >= 0: the multiplier mu
     of the risk is the root of risk = gamma. */
  function capped(z, S, gamma) {
    var free = quadratic(z, S, 1, false, zeros(z.length)), taken = risk(S, free.s);
    if (!taken) return { s: free.s, mu: 0, nu: 0 };
    var mu = Math.sqrt(taken / gamma), s = scaled(free.s, 1 / mu);
    if (s.reduce(function (a, b) { return a + b; }, 0) <= 1) return { s: s, mu: mu, nu: 0 };
    var top = Math.log(mu), low = top - 12, start = zeros(z.length), found;
    start[z.indexOf(Math.max.apply(null, z))] = 1;
    for (var pass = 0; pass < 34; pass++) {
      found = quadratic(z, S, Math.exp((low + top) / 2), true, start);
      start = found.s;
      if (risk(S, start) > gamma) low = (low + top) / 2;
      else top = (low + top) / 2;
    }
    return found;
  }

  /* max z . s with W s <= b and s in {0, 1}, for z in steps of `grain`:
     branch and bound on the relaxation, with the items that its multipliers
     settle taken out at each node. */
  function whole(z, W, b, grain) {
    var best = zeros(z.length), top = 0, nodes = 0;
    function offer(s, room, value) {
      // what still fits, the dearest per use of the room first
      s.map(function (_, i) { return i; }).filter(function (i) { return !s[i] && z[i] > 0; })
        .map(function (i) { return { i: i, rate: z[i] / W.reduce(function (a, row, r) { return a + row[i] / Math.max(room[r], 0.1); }, 0) }; })
        .sort(function (p, q) { return q.rate - p.rate; }).forEach(function (p) {
          if (W.some(function (row, r) { return row[p.i] > room[r] + 1e-9; })) return;
          s[p.i] = 1;
          value += z[p.i];
          room = room.map(function (v, r) { return v - W[r][p.i]; });
        });
      if (value > top + 1e-9) {
        top = value;
        best = s;
      }
    }
    (function node(free, s, room, value) {
      if (nodes++ > 20000) return;
      if (!free.length) return offer(s.slice(), room.slice(), value);
      var part = simplex(free.map(function (i) { return z[i]; }), W.map(function (row) { return free.map(function (i) { return row[i]; }); }), room);
      var bound = value + part.reduce(function (a, x, k) { return a + x * z[free[k]]; }, 0), whole = s.slice(), left = room.slice(), got = value;
      part.forEach(function (x, k) {
        if (x < 1) return;
        whole[free[k]] = 1;
        got += z[free[k]];
        left = left.map(function (v, r) { return v - W[r][free[k]]; });
      });
      offer(whole, left, got);
      if (bound < top + grain - 1e-6) return;
      var split = -1, rest = [], now = s.slice(), space = room.slice(), sure = value;
      part.forEach(function (x, k) {
        var i = free[k], gain = z[i] - W.reduce(function (a, row, r) { return a + part.price[r] * row[i]; }, 0);
        if (x > 0 && x < 1) {
          if (split < 0 || Math.abs(x - 0.5) < Math.abs(part[split] - 0.5)) split = k;
        } else if (bound - Math.abs(gain) < top + grain - 1e-6) {
          if (x) {
            now[i] = 1;
            sure += z[i];
            space = space.map(function (v, r) { return v - W[r][i]; });
          }
          return;
        }
        rest.push(i);
      });
      if (split < 0) return;
      var pick = free[split], others = rest.filter(function (i) { return i !== pick; });
      var after = space.map(function (v, r) { return v - W[r][pick]; }), chosen = now.slice();
      chosen[pick] = 1;
      if (after.every(function (v) { return v >= -1e-9; })) node(others, chosen, after.map(function (v) { return Math.max(0, v); }), sure + z[pick]);
      node(others, now, space, sure);
    })(z.map(function (_, i) { return i; }).filter(function (i) { return z[i] > 0; }), zeros(z.length), b, 0);
    return { s: best, nodes: nodes };
  }

  /* The cheapest perfect matching of a bipartite graph: the nodes of one side
     are matched one by one along a cheapest alternating path, with prices
     that keep every reduced cost at least 0. Returns the edges' indices. */
  function cheapestMatching(count, edges, side, z) {
    var near = Array.from({ length: count }, function () { return []; }), price = zeros(count), mate = filled(count, -1);
    edges.forEach(function (e, i) {
      var a = side[e[0]] ? e[1] : e[0], b = side[e[0]] ? e[0] : e[1];
      near[a].push([b, i]);
    });
    near.forEach(function (list, a) { if (!side[a]) price[a] = list.reduce(function (m, e) { return Math.min(m, z[e[1]]); }, Infinity); });
    near.forEach(function (_, root) {
      if (side[root]) return;
      var dist = filled(count, Infinity), shut = filled(count, false), done = [root], back = [], open = [], a = root, b, k, at;
      dist[root] = 0;
      do {
        // relax the edges of a, then take the nearest open node of the other side
        near[a].forEach(function (e) {
          var d = dist[a] + z[e[1]] - price[a] - price[e[0]];
          if (shut[e[0]] || d >= dist[e[0]]) return;
          if (dist[e[0]] === Infinity) open.push(e[0]);
          dist[e[0]] = d;
          back[e[0]] = [a, e[1]];
        });
        for (at = 0, k = 1; k < open.length; k++) if (dist[open[k]] < dist[open[at]]) at = k;
        b = open.splice(at, 1)[0];
        done.push(b);
        shut[b] = true;
        if (mate[b] < 0) break;
        a = edges[mate[b]][0] === b ? edges[mate[b]][1] : edges[mate[b]][0];
        dist[a] = dist[b];
        done.push(a);
      } while (true);
      done.forEach(function (v) { price[v] += (side[v] ? -1 : 1) * (dist[b] - dist[v]); });
      for (var v = b, before; ; v = edges[before][0] === a ? edges[before][1] : edges[before][0]) {
        a = back[v][0];
        before = mate[a];
        mate[a] = mate[v] = back[v][1];
        if (before < 0) break;
      }
    });
    return mate.filter(function (_, v) { return side[v]; });
  }

  /* The regularisers R(s) = sum r(s_i): r and its first two derivatives, as
     functions of s and t = 1 - s. One with `both` ends needs s below 1; a
     `mass` weighs the second axis more than the first; with `ball` what the two
     axes leave of their total has a term too, see onBall(). */
  var RULES = {
    none: { name: "none", says: "The program as it is. In a linear one each tint has one solution.",
      value: function () { return 0; }, d1: function () { return 0; }, d2: function () { return 0; } },
    quadratic: { name: "quadratic", tex: "\\frac{1}{2} \\lVert s \\rVert^2", says: "As in SparseMAP. Its curvature is the same everywhere, so the grid stays square while the solution starts to move.",
      value: function (s) { return (s * s) / 2; }, d1: function (s) { return s; }, d2: function () { return 1; } },
    weighted: { name: "weighted quadratic", tex: "\\frac{1}{2} s^\\top Q s", mass: 3, says: "As in OptNet, with \\(Q\\) diagonal: 3 on the second axis and 1 elsewhere. The cells of the grid are longer along that axis.",
      value: function (s) { return (s * s) / 2; }, d1: function (s) { return s; }, d2: function () { return 1; } },
    entropy: { name: "entropy", tex: "\\sum_i s_i (\\log s_i - 1)", says: "Keeps every \\(s_i\\) above 0. Its curvature \\(1 / s_i\\) changes with the solution, and the grid bends.",
      value: function (s) { return s * (Math.log(s) - 1); }, d1: function (s) { return Math.log(s); }, d2: function (s) { return 1 / s; } },
    spherical: { name: "spherical", ball: true, tex: "\\sum_i s_i \\log s_i + s_0 \\log s_0", says: "The prediction space becomes a piece of a globe, and the grid its meridians and parallels. \\(s_0\\) is what the two axes leave of their total. The prices of the constraints are held at their values at z.",
      value: function (s) { return s * (Math.log(s) - 1); }, d1: function (s) { return Math.log(s); }, d2: function (s) { return 1 / s; } },
    binary: { name: "binary entropy", both: true, tex: "\\sum_i s_i \\log s_i + (1 - s_i) \\log (1 - s_i)", says: "The entropy from both ends, as in a logistic layer: curvature \\(1 / s_i + 1 / (1 - s_i)\\).",
      value: function (s, t) { return s * Math.log(s) + t * Math.log(t); }, d1: function (s, t) { return Math.log(s / t); }, d2: function (s, t) { return 1 / s + 1 / t; } },
    tsallis: { name: "Tsallis 3/2", tex: "\\frac{4}{3} \\sum_i s_i^{3/2}", says: "Between the quadratic and the entropy, as in 1.5-entmax: it can reach 0. Curvature \\(1 / \\sqrt{s_i}\\).",
      value: function (s) { return (4 / 3) * Math.pow(s, 1.5); }, d1: function (s) { return 2 * Math.sqrt(s); }, d2: function (s) { return 1 / Math.sqrt(s); } },
    root: { name: "square root", tex: "-4 \\sum_i \\sqrt{s_i}", says: "Between the entropy and the log barrier: curvature \\(1 / s_i^{3/2}\\).",
      value: function (s) { return -4 * Math.sqrt(s); }, d1: function (s) { return -2 / Math.sqrt(s); }, d2: function (s) { return Math.pow(s, -1.5); } },
    barrier: { name: "log barrier", tex: "-\\sum_i \\log s_i", says: "Pushes every \\(s_i\\) away from 0, as in an interior point method: curvature \\(1 / s_i^2\\).",
      value: function (s) { return -Math.log(s); }, d1: function (s) { return -1 / s; }, d2: function (s) { return 1 / (s * s); } },
    box: { name: "two-sided barrier", both: true, tex: "-\\sum_i \\log s_i + \\log (1 - s_i)", says: "Pushes every \\(s_i\\) away from 0 and from 1: curvature \\(1 / s_i^2 + 1 / (1 - s_i)^2\\).",
      value: function (s, t) { return -Math.log(s) - Math.log(t); }, d1: function (s, t) { return 1 / t - 1 / s; }, d2: function (s, t) { return 1 / (s * s) + 1 / (t * t); } },
    inverse: { name: "inverse barrier", tex: "\\frac{1}{2} \\sum_i 1 / s_i", says: "Steeper near 0 than the log barrier: curvature \\(1 / s_i^3\\).",
      value: function (s) { return 0.5 / s; }, d1: function (s) { return -0.5 / (s * s); }, d2: function (s) { return Math.pow(s, -3); } },
    cubic: { name: "cubic", tex: "\\frac{1}{6} \\lVert s \\rVert_3^3", says: "Curvature \\(s_i\\): loose near 0 and tight near 1, so the grid bends the other way.",
      value: function (s) { return (s * s * s) / 6; }, d1: function (s) { return (s * s) / 2; }, d2: function (s) { return s; } },
    quartic: { name: "quartic", tex: "\\frac{1}{12} \\lVert s \\rVert_4^4", says: "Curvature \\(s_i^2\\): as the cubic, and stronger.",
      value: function (s) { return Math.pow(s, 4) / 12; }, d1: function (s) { return (s * s * s) / 3; }, d2: function (s) { return s * s; } },
    exponential: { name: "exponential", tex: "\\sum_i e^{s_i}", says: "Curvature \\(e^{s_i}\\): it grows evenly from 1 at \\(s_i = 0\\) to 2.7 at \\(s_i = 1\\).",
      value: function (s) { return Math.exp(s); }, d1: function (s) { return Math.exp(s); }, d2: function (s) { return Math.exp(s); } },
    huber: { name: "pseudo-Huber", tex: "\\sum_i \\sqrt{1 + s_i^2}", says: "Quadratic near 0 and straight far away: curvature \\((1 + s_i^2)^{-3/2}\\).",
      value: function (s) { return Math.sqrt(1 + s * s); }, d1: function (s) { return s / Math.sqrt(1 + s * s); }, d2: function (s) { return Math.pow(1 + s * s, -1.5); } },
    cosh: { name: "log-cosh", tex: "\\sum_i \\log \\cosh s_i", says: "Close to the pseudo-Huber: curvature \\(1 / \\cosh^2 s_i\\).",
      value: function (s) { return Math.log(Math.cosh(s)); }, d1: function (s) { return Math.tanh(s); }, d2: function (s) { return Math.pow(Math.cosh(s), -2); } },
  };

  /* min c . s + (1/2) s' Q s + tau R(s) with A s = a, G s <= h, s' S s <=
     gamma, s >= 0 and s <= 1 if `box`: a primal-dual interior point method.
     Returns s, the multipliers of the rows (A, G, the risk) and of the bounds
     (low, high), and the slope of s on the coordinates `pair` in c there;
     the term of the coordinate `heavy` counts `mass` times. */
  function interior(p) {
    var n = p.c.length, unitCost = Math.max.apply(null, p.c.map(Math.abs)) || 1, rule = RULES[p.rule || "none"], tau = rule === RULES.none ? 0 : p.tau / unitCost;
    var c = scaled(p.c, 1 / unitCost), Q = p.Q && p.Q.map(function (row) { return scaled(row, 1 / unitCost); }), A = p.A || [], G = p.G || [], dense = !!(Q || p.S), end = p.loose ? 1e-6 : 1e-10;
    var m = A.length, k = G.length + (p.S ? 1 : 0), K = A.concat(G), shape = dense ? null : columns(K, n), i, r, pass, step;
    var s = filled(n, p.box ? 0.5 : 1 / n), nu = filled(m, 0).concat(filled(k, 1)), t = filled(k, 1), low = filled(n, 1), high = filled(n, p.box ? 1 : 0);
    function mass(i) { return i === p.heavy ? p.mass : 1; }
    for (pass = 0; pass < 100; pass++) {
      var Ss = p.S && p.S.map(function (row) { return dot(row, s); });
      if (p.S) K = A.concat(G, [{ at: s.map(function (_, i) { return i; }), v: scaled(Ss, 2) }]);
      var grad = c.map(function (v, i) { return v + (Q ? dot(Q[i], s) : 0) + (tau ? tau * mass(i) * rule.d1(s[i], 1 - s[i]) : 0); });
      K.forEach(function (row, r) { if (nu[r]) spread(row, nu[r], grad); });
      var over = G.map(function (row, r) { return along(row, s) - p.h[r]; }).concat(p.S ? [dot(Ss, s) - p.gamma] : []), off = A.map(function (row, r) { return p.a[r] - along(row, s); });
      var gap = 0, miss = 0;
      for (r = 0; r < k; r++) {
        gap += nu[m + r] * t[r];
        miss = Math.max(miss, Math.abs(over[r] + t[r]));
      }
      for (r = 0; r < m; r++) miss = Math.max(miss, Math.abs(off[r]));
      for (i = 0; i < n; i++) {
        gap += low[i] * s[i] + high[i] * (1 - s[i]);
        miss = Math.max(miss, Math.abs(grad[i] - low[i] + high[i]));
      }
      var mu = gap / (k + n * (p.box ? 2 : 1)), aim = 0.12 * mu;
      step = newton();
      if (mu < end && miss < 100 * end) break;
      var d = step(s.map(function (v, i) { return -grad[i] + aim / v - (p.box ? aim / (1 - v) : 0); }), off.concat(over.map(function (v, r) { return -v - aim / nu[m + r]; })));
      var ds = d.s, dn = d.nu, dt = over.map(function (v, r) { return (aim - nu[m + r] * t[r] - t[r] * dn[m + r]) / nu[m + r]; });
      var dlow = s.map(function (v, i) { return (aim - low[i] * v - low[i] * ds[i]) / v; }), dhigh = s.map(function (v, i) { return p.box ? (aim - high[i] * (1 - v) + high[i] * ds[i]) / (1 - v) : 0; });
      var first = 1, second = 1;
      for (i = 0; i < n; i++) {
        if (ds[i] < 0) first = Math.min(first, (-0.95 * s[i]) / ds[i]);
        if (p.box && ds[i] > 0) first = Math.min(first, (0.95 * (1 - s[i])) / ds[i]);
        if (dlow[i] < 0) second = Math.min(second, (-0.95 * low[i]) / dlow[i]);
        if (dhigh[i] < 0) second = Math.min(second, (-0.95 * high[i]) / dhigh[i]);
      }
      for (r = 0; r < k; r++) {
        if (dt[r] < 0) first = Math.min(first, (-0.95 * t[r]) / dt[r]);
        if (dn[m + r] < 0) second = Math.min(second, (-0.95 * nu[m + r]) / dn[m + r]);
      }
      // one step length where the objective bends, as its gradient mixes both
      if (dense || tau) first = second = Math.min(first, second);
      for (i = 0; i < n; i++) {
        s[i] = Math.max(1e-200, p.box ? Math.min(1 - 1e-13, s[i] + first * ds[i]) : s[i] + first * ds[i]);
        low[i] += second * dlow[i];
        high[i] += second * dhigh[i];
      }
      for (r = 0; r < m + k; r++) nu[r] += second * dn[r];
      for (r = 0; r < k; r++) t[r] += first * dt[r];
    }

    /* The Newton system at the current point, factored: (rhs, right) gives the
       step of s and of the multipliers. */
    function newton() {
      var diag = s.map(function (v, i) { return (tau ? tau * mass(i) * rule.d2(v, 1 - v) : 0) + low[i] / v + (p.box ? high[i] / (1 - v) : 0); });
      var add = K.map(function (_, r) { return r < m ? 0 : t[r - m] / nu[r]; }), H, HK, L;
      if (dense) {
        H = factor({ from: zeros(n), rows: diag.map(function (d, i) {
          var row = new Float64Array(i + 1);
          for (var j = 0; j <= i; j++) row[j] = (Q ? Q[i][j] : 0) + (p.S ? 2 * nu[m + k - 1] * p.S[i][j] : 0) + (i === j ? d : 0);
          return row;
        }) });
        HK = K.map(function (row) {
          var v = zeros(n);
          spread(row, 1, v);
          return solved(H, v);
        });
        L = factor({ from: zeros(K.length), rows: K.map(function (row, r) {
          var out = new Float64Array(r + 1);
          for (var q = 0; q <= r; q++) out[q] = along(row, HK[q]) + (q === r ? add[r] : 0);
          return out;
        }) });
      } else {
        L = factor(gram(shape, diag.map(function (d) { return 1 / d; }), add));
      }
      return function (rhs, right) {
        var first = dense ? Array.from(solved(H, rhs)) : rhs.map(function (v, i) { return v / diag[i]; });
        var dn = solved(L, K.map(function (row, r) { return along(row, first) - right[r]; })), out = rhs.slice();
        if (dense) {
          out = first;
          HK.forEach(function (row, r) { for (var i = 0; i < n; i++) out[i] -= row[i] * dn[r]; });
        } else {
          K.forEach(function (row, r) { spread(row, -dn[r], out); });
          for (var i = 0; i < n; i++) out[i] /= diag[i];
        }
        return { s: out, nu: dn };
      };
    }
    var slope = (p.pair || []).map(function (a) {
      var e = zeros(n);
      e[a] = -1 / unitCost;
      var d = step(e, zeros(m + k)).s;
      return p.pair.map(function (b) { return d[b]; });
    });
    return { s: s, nu: scaled(nu, unitCost), low: scaled(low, unitCost), high: scaled(high, unitCost), slack: t, slope: slope, rounds: pass, miss: miss };
  }

  /* The same for the spherical rule. With s_0 = whole - s_1 - s_2 as a
     coordinate of its own, in a row of its own, the entropy of the three has
     the curvature of a sphere of radius 2 sqrt(whole). The coordinate kept is
     s_0 / whole, to lie below 1 as the others. */
  function onBall(p, pair, whole) {
    var n = p.c.length, m = (p.A || []).length;
    function wider(Q) { return Q && Q.map(function (row) { return row.concat(0); }).concat([zeros(n + 1)]); }
    var found = interior(Object.assign({}, p, {
      c: p.c.concat(p.tau * whole * Math.log(whole)), Q: wider(p.Q), S: wider(p.S), heavy: n, mass: whole,
      A: (p.A || []).concat([{ at: pair.slice().sort(function (a, b) { return a - b; }).concat(n), v: [1, 1, whole] }]), a: (p.a || []).concat(whole),
    }));
    ["s", "low", "high"].forEach(function (k) { found[k] = found[k].slice(0, n); });
    found.nu.splice(m, 1);
    return found;
  }

  // ---- the benchmarks: an instance for each seed

  /* What an instance holds: z (predicted) and truth, its exact solve(z), the
     name of each coordinate, and its program: table lists the rows other than
     bounds, program(z) the same as a problem for interior(), view(a, b) the
     two rows that the requirement space is drawn in. `again` counts the draws
     of the prediction for one input, `given` holds numbers of the program
     that the reader has set. */

  /* A row f . s <= high, or = high if `equal`; `most` is the largest value
     that a decision can give it. */
  function affine(label, row, high, equal, low) {
    return { label: label, row: row, high: high, equal: equal, most: sum(row.v), low: equal ? high : low || 0, from: (equal ? -0.15 : -0.08) * (high || 1), to: (equal ? 1.6 : 1.35) * (high || 1),
      value: function (s) { return along(row, s); }, gradient: function () { return row; } };
  }
  function ones(n) { return { at: filled(n, 0).map(function (_, i) { return i; }), v: filled(n, 1) }; }
  function noise(u, seed, again) { return again ? source(7919 * seed + 104729 * again) : u; }

  /* A coordinate in TeX, as z with its name for an index, and the bound b or
     the slack r of a row in the same way. */
  function indexed(letter, mark) { return letter + (mark ? "_{" + mark + "}" : ""); }
  function coordinate(it, letter, i) { return indexed(letter, it.mark(i)); }

  /* A program on the edges of a graph: best(z) lists the chosen edges, and
     every node has `degree` of them. With entries of F or bounds b of the
     reader's own in `given` it becomes the linear program of its rows with 0
     <= s <= 1, where an equality that cannot be met keeps a slack at a high
     price. `parts` are sets S of nodes, each with a row for the edges inside
     it, at most |S| - 1; the reader can change them too. */
  function onEdges(it, edges, nodes, degree, what, best, given, parts) {
    var at = nodes.map(function () { return []; }), n = edges.length, dear = 20 * it.reach, w = given.w || {};
    var b = nodes.map(function (_, v) { var own = (given.b || {})[v]; return own === undefined ? degree : own; });
    edges.forEach(function (e, i) {
      at[e[0]].push(i);
      at[e[1]].push(i);
    });
    it.edges = edges;
    it.nodes = nodes;
    it.degree = degree;
    it.free = [w, given.b, given.h].some(function (own) { return own && Object.keys(own).length; });
    it.box = true;
    it.name = function (i) { return nodes[edges[i][0]] + " - " + nodes[edges[i][1]]; };
    it.mark = function (i) { return "\\text{" + it.name(i) + "}"; };
    it.table = at.map(function (list, v) {
      var r = affine(what + " " + nodes[v], { at: list, v: list.map(function (e) { var own = w[v + "," + e]; return own === undefined ? 1 : own; }) }, b[v], true);
      r.node = v;
      r.mark = "\\text{" + nodes[v] + "}";
      return r;
    });
    var rows = it.table;
    parts = (parts || []).slice();
    Object.keys(given.s || {}).forEach(function (k) { parts[k] = given.s[k]; });
    it.parts = parts.map(function (S, k) {
      var own = (given.h || {})[k], at = [];
      edges.forEach(function (e, i) { if (S.indexOf(e[0]) >= 0 && S.indexOf(e[1]) >= 0) at.push(i); });
      var r = affine("edges inside part " + (k + 1), { at: at, v: filled(at.length, 1) }, own === undefined ? Math.max(0, S.length - 1) : own, false);
      r.part = S;
      r.mark = "S_{" + (k + 1) + "}";
      return r;
    });
    var loops = it.parts.filter(function (r) { return r.part.length > 1; });
    it.table = rows.concat(loops);
    function missed(s) { return rows.map(function (r) { return Math.max(0, r.high - r.value(s)); }); }
    var G = loops.map(function (r) { return r.row; }), h = loops.map(function (r) { return r.high; });
    it.program = function (z) {
      if (!it.free) return { c: z, A: rows.map(function (r) { return r.row; }), a: b, G: G, h: h, box: true };
      // a coordinate more for each row: the part of b that is not met
      var c = z.slice();
      rows.forEach(function (r) { if (!r.high) r.row.at.forEach(function (e, k) { if (r.row.v[k]) c[e] = 10 * dear; }); });
      return {
        c: c.concat(b.map(function (v) { return dear * v; })),
        G: G, h: h, A: rows.map(function (r, v) { return b[v] ? { at: r.row.at.concat(n + v), v: r.row.v.concat(b[v]) } : { at: [n + v], v: [1] }; }),
        a: b.map(function (v) { return v || 0.5; }), box: true,
      };
    };
    it.solve = it.free ? function (z) {
      return interior(it.program(z)).s.slice(0, n).map(function (v) { return v < 1e-6 ? 0 : v > 1 - 1e-6 ? 1 : v; });
    } : function (z) {
      var s = zeros(n);
      best(z).forEach(function (i) { s[i] = 1; });
      return s;
    };
    // the price of what a solution misses
    if (it.free) it.missing = function (s) { return dear * sum(missed(s)); };
    it.view = function (a, b) {
      function other(e, f) { return f.indexOf(e[0]) < 0 ? e[0] : e[1]; }
      return [rows[other(edges[a], edges[b])], rows[other(edges[b], edges[a])]];
    };
    return it;
  }

  /* The parts of n nodes that a solution x leaves with less than two edges
     out: its separate loops, or where all hangs together the loosest part, by
     Stoer and Wagner's search for the least cut. Each as its smaller side. */
  function loose(n, edges, x) {
    var w = Array.from({ length: n }, function () { return new Float64Array(n); }), all = w.map(function (_, v) { return v; }), seen = {}, parts = [];
    edges.forEach(function (e, i) { w[e[0]][e[1]] = w[e[1]][e[0]] = x[i]; });
    all.forEach(function (root) {
      if (seen[root]) return;
      var part = [root];
      seen[root] = true;
      for (var k = 0; k < part.length; k++) all.forEach(function (v) {
        if (seen[v] || w[part[k]][v] < 1e-4) return;
        seen[v] = true;
        part.push(v);
      });
      parts.push(part);
    });
    if (parts.length < 2) {
      var groups = all.map(function (v) { return [v]; }), left = all.slice(), least = 2 - 1e-3;
      parts = [];
      while (left.length > 1) {
        // the nodes in the order in which they are tied to those before
        var out = left.slice(1), tied = out.map(function (v) { return w[left[0]][v]; }), last = left[0], before, most;
        while (out.length) {
          var k = tied.indexOf(Math.max.apply(null, tied));
          before = last;
          last = out.splice(k, 1)[0];
          most = tied.splice(k, 1)[0];
          out.forEach(function (v, q) { tied[q] += w[last][v]; });
        }
        if (most < least) {
          least = most;
          parts = [groups[last]];
        }
        groups[before] = groups[before].concat(groups[last]);
        left.forEach(function (v) { w[before][v] = w[v][before] = w[before][v] + w[last][v]; });
        left.splice(left.indexOf(last), 1);
      }
    }
    return parts.map(function (S) {
      return (2 * S.length > n ? all.filter(function (v) { return S.indexOf(v) < 0; }) : S).sort(function (a, b) { return a - b; });
    }).filter(function (S, i, parts) { return S.length > 2 && parts.findIndex(function (T) { return T.join() === S.join(); }) === i; });
  }
  /* The parts S whose loops are cut off, in the order in which they come up:
     the relaxation is solved with the rows of the nodes alone, then again with
     a row for every part it leaves loose, until none is left. */
  function generated(n, edges, z) {
    var at = filled(n, 0).map(function () { return []; }), parts = [], more;
    edges.forEach(function (e, i) { e.forEach(function (v) { at[v].push(i); }); });
    var A = at.map(function (list) { return { at: list, v: filled(list.length, 1) }; }), G = [];
    do {
      more = loose(n, edges, interior({ c: z, A: A, a: filled(n, 2), G: G, h: parts.map(function (S) { return S.length - 1; }), box: true, loose: true }).s);
      more = more.filter(function (S) { return parts.every(function (T) { return T.join() !== S.join(); }); });
      more.forEach(function (S) {
        var inside = [];
        edges.forEach(function (e, i) { if (S.indexOf(e[0]) >= 0 && S.indexOf(e[1]) >= 0) inside.push(i); });
        parts.push(S);
        G.push({ at: inside, v: filled(inside.length, 1) });
      });
    } while (more.length);
    return parts;
  }

  var SIZE = 40, cuts = {};
  function makeTsp(seed, again, given) {
    var u = source(1000 + seed), all = EXAMPLE.countries, pool = all.map(function (_, i) { return i; }), pick = [], edges = [], i, j;
    while (pick.length < SIZE) pick.push(pool.splice(Math.floor(u() * pool.length), 1)[0]);
    var at = pick.map(function (c) {
      var lon = (all[c][1] * Math.PI) / 180, lat = (all[c][2] * Math.PI) / 180;
      return [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
    });
    u = noise(u, seed + 1, again);
    var seen = at.map(function (p) { return p.map(function (x) { return x + 0.04 * normal(u); }); });
    for (i = 0; i < SIZE; i++) for (j = i + 1; j < SIZE; j++) edges.push([i, j]);
    function distances(p) { return edges.map(function (e) { var d = minus(p[e[0]], p[e[1]]); return Math.sqrt(dot(d, d)); }); }
    var index = {};
    edges.forEach(function (e, i) { index[e[0] * SIZE + e[1]] = index[e[1] * SIZE + e[0]] = i; });
    var it = { sense: 1, reach: 1, flags: pick, at: seen, z: distances(seen), truth: distances(at), index: index };
    var key = seed + "," + again;
    it.order = function (z) {
      var cost = new Float64Array(SIZE * SIZE);
      edges.forEach(function (e, i) { cost[e[0] * SIZE + e[1]] = cost[e[1] * SIZE + e[0]] = z[i]; });
      return shortestTour(SIZE, cost);
    };
    return onEdges(it, edges, pick.map(function (c) { return all[c][0]; }), 2, "edges at", function (z) {
      var t = it.order(z);
      return t.map(function (v, k) { return index[v * SIZE + t[(k + 1) % SIZE]]; });
    }, given, (cuts[key] = cuts[key] || generated(SIZE, edges, it.z)));
  }

  var GRID = 24, COPIES = 8;
  function makeMatching(seed, again, given) {
    var u = source(2000 + seed), edges = [], count = GRID * GRID, side = [], i;
    var digits = Array.from({ length: count }, function () { return Math.floor(10 * u()); });
    var copies = digits.map(function () { return Math.floor(COPIES * u()); });
    u = noise(u, seed + 2, again);
    var seen = digits.map(function (d) { return Math.max(0, d + 0.5 * normal(u)); });
    for (i = 0; i < count; i++) {
      side.push((Math.floor(i / GRID) + (i % GRID)) % 2);
      if (i % GRID < GRID - 1) edges.push([i, i + 1]);
      if (i + GRID < count) edges.push([i, i + GRID]);
    }
    function costs(c) { return edges.map(function (e) { return 10 * c[e[0]] + c[e[1]]; }); }
    var it = { sense: 1, reach: 30, digits: digits, copies: copies, costs: seen, z: costs(seen), truth: costs(digits) };
    var nodes = digits.map(function (_, v) { return "(" + (Math.floor(v / GRID) + 1) + "," + (v % GRID + 1) + ")"; });
    return onEdges(it, edges, nodes, 1, "pairs of cell", function (z) { return cheapestMatching(count, edges, side, z); }, given);
  }

  /* A Knapsack with the weights W, one row per capacity, and capacities b;
     a fractional one, as the binary one is in training. */
  function pack(it, W, b, given) {
    W = W.map(function (row, r) { return row.map(function (w, i) { var v = (given.w || {})[r + "," + i]; return v === undefined ? w : v; }); });
    b = b.map(function (v, r) { return (given.b || {})[r] === undefined ? v : given.b[r]; });
    it.W = W;
    it.b = b;
    it.sense = -1;
    it.reach = 4;
    it.box = true;
    it.name = function (i) { return "item " + (i + 1); };
    it.mark = function (i) { return String(i + 1); };
    it.solve = function (z) { return simplex(z, W, b); };
    it.table = W.map(function (row, i) { return affine(W.length > 1 ? "load of capacity " + (i + 1) : "weight in the bag", sparse(row), b[i], false); });
    it.table.forEach(function (r, i) { r.mark = W.length > 1 ? String(i + 1) : ""; });
    it.program = function (z) { return { c: scaled(z, -1), G: it.table.map(function (r) { return r.row; }), h: b, box: true }; };
    it.view = function (a, _, s) {
      if (W.length < 2) return [it.table[0], Object.assign(affine("share of " + it.name(a), { at: [a], v: [1] }, 1, false), { mark: "\\text{share}" })];
      // the fullest capacity and the emptiest one
      var use = it.table.slice().sort(function (p, q) { return q.value(s) / q.high - p.value(s) / p.high; });
      return [use[0], use[use.length - 1]];
    };
    return it;
  }

  function makeFractional(seed, again, given) {
    var u = source(3000 + seed), w = EXAMPLE.fknap.w;
    var truth = w.map(function () { return round(1 + 9 * u(), 1); });
    u = noise(u, seed + 3, again);
    var z = truth.map(function (v) { return round(Math.max(0.1, v + normal(u)), 1); });
    return pack({ z: z, truth: truth }, [w], [round(0.3 * sum(w), 1)], given);
  }

  function makeBinary(seed, again, given) {
    var u = source(6000 + seed), W = EXAMPLE.bknap.w;
    var truth = W[0].map(function () { return round(1 + 9 * u(), 1); });
    u = noise(u, seed + 4, again);
    var z = truth.map(function (v) { return round(Math.max(0.1, v + normal(u)), 1); });
    return pack({ z: z, truth: truth, seed: seed }, W, W.map(function (row) { return round(sum(row) / 2, 2); }), given);
  }

  /* A portfolio: full(z) gives the allocation with its multipliers. */
  function invest(it, S) {
    it.S = S;
    it.sense = -1;
    it.smooth = true;
    it.name = function (i) { return "asset " + (i + 1); };
    it.mark = function (i) { return String(i + 1); };
    it.solve = function (z) { return it.full(z).s; };
    // the z of asset i at which it enters an allocation that holds none of it
    it.entry = function (i, found) { return found.mu * dot(S[i], found.s) + found.nu; };
    return it;
  }

  function makeCapped(seed, again, given) {
    var u = source(4000 + seed), load = EXAMPLE.sport.load, own = EXAMPLE.sport.own;
    var S = load.map(function (a, i) { return load.map(function (b, j) { return dot(a, b) + (i === j ? own[i] : 0); }); });
    var truth = own.map(function () { return round(0.05 + 0.03 * normal(u), 3); });
    u = noise(u, seed + 5, again);
    var z = truth.map(function (v) { return round(v + 0.015 * normal(u), 3); });
    var even = own.map(function () { return 1 / own.length; }), gamma = given.gamma || round(2.25 * risk(S, even), 6), all = ones(own.length);
    var it = invest({ z: z, truth: truth, gamma: gamma, reach: 0.06, seed: seed }, S), at = all.at;
    it.full = function (z) { return capped(z, S, gamma); };
    var budget = affine("budget spent", all, 1, false);
    budget.to = 1.5;
    budget.most = 1;
    budget.mark = "\\text{budget}";
    var cap = { mark: "\\text{risk}", label: "risk \\(s^\\top \\Sigma s\\) over its cap \\(\\gamma\\)", low: 0, high: 1, from: -0.08, to: 1.5, unit: gamma, most: Math.max.apply(null, S.map(function (row, i) { return row[i]; })) / gamma,
      value: function (s) { return risk(S, s) / gamma; }, gradient: function (s) { return { at: at, v: S.map(function (row) { return (2 * dot(row, s)) / gamma; }) }; } };
    it.table = [budget, cap];
    it.program = function (z) { return { c: scaled(z, -1), G: [all], h: [1], S: S, gamma: gamma }; };
    it.view = function () { return [cap, budget]; };
    return it;
  }

  function makeSeries(seed, again, given) {
    var u = source(5000 + seed), n = 89, days = 63, drift = [], load = [], past = [], i, j, d;
    for (i = 0; i < n; i++) {
      drift.push(0.1 * normal(u));
      load.push([0.6 * normal(u), 0.6 * normal(u), 0.6 * normal(u)]);
    }
    for (d = 0; d < days; d++) {
      var f = [normal(u), normal(u), normal(u)];
      past.push(load.map(function (l, i) { return drift[i] + dot(l, f) + 0.8 * normal(u); }));
    }
    var mean = drift.map(function (_, i) { return sum(past.map(function (r) { return r[i]; })) / days; }), S = [];
    var off = past.map(function (r) { return minus(r, mean); });
    for (i = 0; i < n; i++) S.push(zeros(n));
    for (i = 0; i < n; i++) for (j = 0; j <= i; j++) {
      var c = 0;
      for (d = 0; d < days; d++) c += off[d][i] * off[d][j];
      S[i][j] = S[j][i] = c / (days - 1) + (i === j ? 1e-4 : 0);
    }
    u = noise(u, seed + 6, again);
    var z = mean.map(function (v) { return round(v + 0.05 * normal(u), 3); }), dread = given.lambda || 2, all = ones(n);
    var it = invest({ z: z, truth: drift, past: past, reach: 0.3, lambda: dread }, S);
    it.full = function (z) {
      var start = zeros(n);
      start[z.indexOf(Math.max.apply(null, z))] = 1;
      return quadratic(z, S, dread, true, start);
    };
    var budget = affine("budget spent", all, 1, true), Q = S.map(function (row) { return scaled(row, dread); });
    budget.from = -0.08;
    budget.to = 1.5;
    budget.most = 1;
    budget.mark = "\\text{budget}";
    it.table = [budget];
    it.program = function (z) { return { c: scaled(z, -1), A: [all], a: [1], Q: Q }; };
    it.view = function (a) {
      var share = affine("share of " + it.name(a), { at: [a], v: [1] }, Infinity, false);
      share.mark = "\\text{share}";
      share.from = -0.06;
      share.to = 0.3;
      return [budget, share];
    };
    return it;
  }

  var BENCH = {
    tsp: {
      label: "TSP", make: makeTsp, predictor: "ConvNet", solver: "ILP",
      about: "Travelling Salesman Problem: the shortest tour through the capitals of 40 countries. The network sees only their flags and predicts where each capital lies; the distances between the predictions are z.",
      xtitle: "Input x (40 flags)", ztitle: "Predicted z (distances)", stitle: "Decision s (a tour)", best: ["the shortest tour \\(s^\\star(z)\\)", "for the given distances \\(z\\)"], what: "distance", got: "used by the tour", share: "How much of each direct leg the tour uses: 0% avoids it, 100% travels it.",
      program: ["\\(\\min\\ z^\\top s\\)", ["\\(\\sum_j s_{ij} = 1, \\sum_i s_{ij} = 1\\)", "one way out, one way in"], ["\\(\\sum_{i,j \\in S} s_{ij} \\le |S| - 1\\)", "no tour of a part \\(S\\)"], ["\\(s \\in \\{0, 1\\}^{1600}\\)", "each edge, both ways"]],
      tips: ["s picks the edges of the tour; z holds their lengths.", "Every capital is left once and entered once. Drawn without directions, two edges meet at each capital.", "No closed loop may leave capitals out.", "An edge is in the tour or it is not. Each of the 780 edges is here twice, once for each way."],
      equal: [["\\(\\sum_{e \\ni i} s_e = 2,\\quad i = 1, \\dots, 40\\)", "The edges that the tour has at each of the 40 countries"]],
      below: [["\\(\\sum_{e \\subset S} s_e \\le |S| - 1\\) for each part \\(S\\)", "No shorter loop inside a part S of the countries", true], ["\\(0 \\le s_e \\le 1,\\quad e = 1, \\dots, 780\\)", "The bounds of each edge; a tour takes it whole or not"]],
own: "With numbers of your own it is no longer a tour but the linear program of these rows. A country whose row cannot be met keeps a slack.",
    },
    fknap: {
      label: "Fractional Knapsack", make: makeFractional, predictor: "Linear \\(8 \\to 1\\)", solver: "LP",
      about: "Fractional Knapsack: fill one bag, with a limit on its weight, with the most valuable items. An item may go in partly. The network predicts each item's value from its 8 features.",
      xtitle: "Input x (items to pack)", ztitle: "Predicted z (item values)", stitle: "Decision s (the bag)", best: ["the best filling \\(s^\\star(z)\\)", "for the given values \\(z\\)"], what: "value", got: "put in the bag", share: "How much of each item goes into the bag: 0% stays out, 100% goes in whole.",
      gives: ["a value for each item:", "\\(48 \\times 8 \\to 48\\)"],
      program: ["\\(\\max\\ z^\\top s\\)", ["\\(w^\\top s \\le W\\)", "one capacity"], ["\\(s \\in [0, 1]^{48}\\)", "partial items allowed"]],
      below: [["\\(w^\\top s \\le W\\)", "The weight in the bag"], ["\\(0 \\le s_i \\le 1,\\quad i = 1, \\dots, 48\\)", "The bounds of each item's share"]],
      tips: ["s holds the share of each item that goes in; z its value.", "The weights of what goes in stay within the bag's capacity.", "Nothing goes in less than not at all or more than once."],
    },
    bknap: {
      label: "Binary Knapsack", make: makeBinary, predictor: "Linear \\(5 \\to 100\\)", solver: "ILP",
      about: "Binary Knapsack, on PEAR's protocol: 100 items and five capacities at once, such as weight and volume. An item goes in whole or stays out; in training shares are allowed.",
      xtitle: "Input x", ztitle: "Predicted z (item profits)", stitle: "Decision s (the bag)", best: ["the best filling \\(s^\\star(z)\\)", "for the given profits \\(z\\)"], what: "profit", got: "put in the bag", share: "How much of each item goes into the bag: 0% stays out, 100% goes in whole.",
      gives: ["a profit for each item:", "\\(5 \\to 100\\)"],
      program: ["\\(\\max\\ z^\\top s\\)", ["\\(w_j^\\top s \\le b_j,\\ j = 1, \\dots, 5\\)", "five capacities"], ["\\(s \\in [0, 1]^{100}\\)", "in training"], ["\\(s \\in \\{0, 1\\}^{100}\\)", "in validation and test"]],
      below: [["\\(w_j^\\top s \\le b_j,\\quad j = 1, \\dots, 5\\)", "What the items use of each of the five capacities"], ["\\(0 \\le s_i \\le 1,\\quad i = 1, \\dots, 100\\)", "The bounds of each item's share, as in training"]],
      tips: ["s says which items go in; z holds their profits.", "Every item uses some of each of the five capacities.", "The surrogate that training differentiates allows shares of an item.", "The decisions that are scored are whole."],
    },
    sport: {
      label: "Synthetic Portfolio", make: makeCapped, predictor: "Linear \\(5 \\to 50\\)", solver: "QCQP",
      about: "Synthetic Portfolio: split a budget over 50 assets for the highest return, with the risk under a cap.",
      xtitle: "Input x", ztitle: "Predicted z (asset returns)", stitle: "Decision s (shares)", best: ["the best portfolio \\(s^\\star(z)\\)", "for the given returns \\(z\\)"], what: "return", got: "share of the budget", share: "How much of the budget goes into each asset.",
      gives: ["a return for each asset:", "\\(5 \\to 50\\)"],
      program: ["\\(\\max\\ z^\\top s\\)", ["\\(s^\\top \\Sigma s \\le \\gamma\\)", "a cap on the risk"], ["\\(\\mathbf{1}^\\top s \\le 1\\)", "the budget"], ["\\(s \\ge 0,\\ s \\in \\mathbb{R}^{50}\\)", "no short positions"]],
      below: [["\\(s^\\top \\Sigma s \\le \\gamma\\)", "The risk of the portfolio under its cap"], ["\\(\\mathbf{1}^\\top s \\le 1\\)", "The budget"], ["\\(s_i \\ge 0,\\quad i = 1, \\dots, 50\\)", "No share is negative"]],
      tips: ["s holds the share of the budget in each asset; z its return.", "The variance of the portfolio stays under \\(\\gamma\\).", "The shares add up to at most the budget.", "No share is negative."],
    },
    tport: {
      label: "Time-series Portfolio", make: makeSeries, predictor: "DLinear", solver: "QP",
      about: "Time-series Portfolio, on PEAR's protocol: from 63 days of returns of 89 assets, forecast the next 21 days, and split the whole budget with return weighed against risk.",
      xtitle: "Input x (price histories)", ztitle: "Predicted z (asset returns)", stitle: "Decision s (shares)", best: ["the best portfolio \\(s^\\star(z)\\)", "for the given returns \\(z\\)"], what: "return", got: "share of the budget", share: "How much of the budget goes into each asset.",
      gives: ["forecasts 21 days:", "\\(89 \\times 63 \\to 89 \\times 21\\)"],
      program: ["\\(\\max\\ z^\\top s - \\frac{\\lambda}{2} s^\\top \\widehat{\\Sigma} s\\)", ["\\(\\mathbf{1}^\\top s = 1\\)", "the whole budget"], ["\\(s \\ge 0,\\ s \\in \\mathbb{R}^{89}\\)", "no short positions"]],
      equal: [["\\(\\mathbf{1}^\\top s = 1\\)", "The whole budget is spent"]],
      below: [["\\(s_i \\ge 0,\\quad i = 1, \\dots, 89\\)", "No share is negative"]],
      tips: ["The return, less the risk times \\(\\lambda / 2\\).", "The shares add up to the budget.", "No share is negative."],
    },
    match: {
      label: "MNIST Matching", make: makeMatching, predictor: "PureConvNet", solver: "LP",
      about: "MNIST Matching: pair up the 576 cells of a 24 \u00d7 24 grid of handwritten digits, each with a neighbour, at the least total cost. A pair of digits costs the two-digit number they form.",
      xtitle: "Input x (a grid of digits)", ztitle: "Predicted z (edge costs)", stitle: "Decision s (pairs)", best: ["the cheapest pairing \\(s^\\star(z)\\)", "for the given costs \\(z\\)"], what: "cost", got: "taken as a pair", share: "How far the two cells count as a pair: 0% not at all, 100% they are one.",
      gives: ["reads each digit \\(c_v\\):", "\\(z_{uv} = 10\\, c_u + c_v\\)"],
      program: ["\\(\\min\\ z^\\top s\\)", ["\\(\\sum_{e \\in \\delta(v)} s_e = 1\\)", "each cell in one pair"], ["\\(s \\in [0, 1]^{1104}\\)", "an optimum is whole"]],
      equal: [["\\(\\sum_{e \\in \\delta(v)} s_e = 1,\\quad v = 1, \\dots, 576\\)", "The pairs that each cell is in"]],
      below: [["\\(0 \\le s_e \\le 1,\\quad e = 1, \\dots, 1104\\)", "The bounds of each edge"]],
      tips: ["s picks the pairs; z holds their costs.", "The edges at a cell v add up to 1: it has one partner.", "The grid's two colours make every corner of this set whole, so the linear program gives a matching."],
own: "With numbers of your own it is the linear program of these rows. A cell whose row cannot be met keeps a slack.",
    },
  };

  // ---- the state that the figures share, and what it says

  var START = {
    problem: "tsp", seed: { tsp: 101, fknap: 0, bknap: 0, sport: 12, tport: 7, match: 31 }, noise: { tsp: 0, fknap: 0, bknap: 0, sport: 0, tport: 0, match: 0 },
    axes: {}, edit: {}, given: {}, rule: "none", tau: {}, view: [36, 54],
  };
  var SHARED = Object.keys(START);

  /* `values` with the entry of the current benchmark set, or cleared. */
  function put(state, key, value) {
    var out = {};
    out[key] = Object.assign({}, state[key]);
    if (value === undefined) delete out[key][state.problem];
    else out[key][state.problem] = value;
    return out;
  }

  /* The values a z can take: a distance on the unit globe, a profit and a cost
     are never negative, a return may be. */
  var RANGE = { tsp: [0, Infinity], fknap: [0, Infinity], bknap: [0, Infinity], match: [0, Infinity], sport: [-Infinity, Infinity], tport: [-Infinity, Infinity] };

  /* The instance a state shows; its z has the reader's own values in it. */
  var made = {};
  function instance(state) {
    var p = state.problem, given = state.given[p] || {}, key = [p, state.seed[p], state.noise[p], JSON.stringify(given)].join(), edit = state.edit[p];
    var it = (made[key] = made[key] || Object.assign(BENCH[p].make(state.seed[p], state.noise[p], given), { key: key, planes: {}, lists: {}, grids: {}, bodies: {}, range: RANGE[p] }));
    if (!edit || !Object.keys(edit).length) return it;
    var more = JSON.stringify(edit);
    if (it.last && it.last.edit === more) return it.last;
    it.last = null;
    var now = Object.create(it);
    now.z = it.z.slice();
    Object.keys(edit).forEach(function (i) { now.z[i] = edit[i]; });
    now.edit = more;
    now.key = key + more;
    now.drawn = it;
    return (it.last = now);
  }

  /* The two axes of z that the spaces are drawn on: those chosen by the
     reader, or a choice that the prediction gets wrong and one it misses. */
  function axes(state) {
    if (state.axes[state.problem]) return state.axes[state.problem];
    var it = instance(state), from = it.drawn || it, given = state.given[state.problem];
    if (given && Object.keys(given).length) return axes(Object.assign({}, state, put(state, "given")));
    from.auto = from.auto || choice(from, state);
    return from.auto;
  }

  function met(r, s) { return r.high - r.value(s) < 1e-5 * (r.high || 1); }
  function tight(it, s) { return it.table.filter(function (r) { return met(r, s); }); }

  /* Of the pairs of a wrong choice (a) and a missed one (b), the one that shows
     most: three colours or more, the predicted z away from their borders, the
     true z in another colour, and a push of which VSJ keeps a part that can be
     seen and that gives up a for b. */
  function choice(it, state) {
    var s = it.solve(it.z), gap = minus(s, it.solve(it.truth)), order = gap.map(function (_, i) { return i; });
    var wrong = order.filter(function (i) { return gap[i] > 1e-6; }).sort(function (i, j) { return gap[j] - gap[i]; }).slice(0, 40);
    var missed = order.filter(function (i) { return gap[i] < -1e-6; }).sort(function (i, j) { return gap[i] - gap[j]; });
    if (!wrong.length) wrong = order.filter(function (i) { return s[i] > 0; }).slice(0, 16);
    if (!missed.length) missed = order.filter(function (i) { return !s[i]; });
    var asked = scaled(it.truth, -it.sense), one = filled(s.length, 1), rows = weighing(Object.assign({}, state, put(state, "edit"), put(state, "axes", [0, 1]), { rule: "none", weighting: "adaptive", mu: -2 }), s), kept = surrogate(one, one, rows.rows, rows.bounds).move(asked), pairs = [];
    wrong.forEach(function (a) {
      missed.slice(0, 40).forEach(function (b) {
        if (a === b) return;
        // how much of the push is kept, and how evenly it trades a for b
        var part = [kept[a], kept[b]], most = Math.max(Math.abs(part[0]), Math.abs(part[1])) || 1;
        pairs.push({ pair: [a, b], seen: Math.min(1, (3 * Math.hypot(part[0], part[1])) / (Math.hypot(asked[a], asked[b]) || 1)) + Math.max(0, Math.min(-part[0], part[1]) / most) });
      });
    });
    pairs.sort(function (p, q) { return q.seen - p.seen; });
    var best = null, top = -1;
    pairs.slice(0, 8).some(function (p) {
      var cut = plane(it, p.pair), w = cut.window, wide = w[1] - w[0], z = p.pair.map(function (i) { return it.z[i]; });
      var apart = Math.max(Math.abs(cut.truth[0] - z[0]), Math.abs(cut.truth[1] - z[1])) / wide;
      // the curved borders of the smooth problems carry no solution of their own
      var list = it.smooth ? [] : cut.cells, room = Infinity;
      function totals(at) { return list.map(function (c) { return it.sense * (dot(it.z, c.s) + c.v[0] * (at[0] - z[0]) + c.v[1] * (at[1] - z[1])); }); }
      function least(at) { var t = totals(at); return list[t.indexOf(Math.min.apply(null, t))]; }
      var own = least(z), all = totals(z), low = Math.min.apply(null, all);
      list.forEach(function (c, k) {
        if (c !== own) room = Math.min(room, (all[k] - low) / (Math.hypot(c.v[0] - own.v[0], c.v[1] - own.v[1]) || 1e-9) / wide);
      });
      var score = Math.min(3, cut.cells.length) + Math.min(1, apart / 0.2) + Math.min(1, room / 0.1) + (least(cut.truth) !== own ? 1 : 0) + (own && least(cut.truth).v[0] < own.v[0] && least(cut.truth).v[1] > own.v[1] ? 1 : 0) + p.seen;
      if (score > top) {
        top = score;
        best = p;
      }
      return score > 8.6;
    });
    return best.pair;
  }

  /* The weight tau of the regulariser: what the reader has typed for it here,
     or such that the slope of R changes by a share of the spread of z over the
     usual size of s. */
  function strength(state, it) {
    if (state.rule === "none") return 0;
    var own = state.tau[state.problem + " " + state.rule];
    if (own) return own;
    var m = it.smooth ? 0.15 : 1, slope = RULES[state.rule].d1, change = slope(0.9 * m, 1 - 0.9 * m) - slope(0.1 * m, 1 - 0.1 * m);
    return Number(((0.14 * it.reach) / change).toPrecision(2));
  }
  /* The program of an instance with the regulariser of a state. */
  function regularised(state, z, more) {
    var it = instance(state);
    var rule = RULES[state.rule], pair = axes(state), p = Object.assign(it.program(z), { rule: state.rule, tau: strength(state, it), heavy: pair[1], mass: rule.mass || 1 }, more);
    var found = rule.ball ? onBall(p, pair, it.box ? 2 : 1) : interior(p);
    if (it.free) ["s", "low", "high"].forEach(function (k) { found[k] = found[k].slice(0, it.z.length); });
    return found;
  }

  /* The solution at the predicted z: of the program as it is, or with the
     regulariser, where the ILPs are relaxed to 0 <= s <= 1. */
  function solution(state) {
    var it = instance(state), key = state.rule + strength(state, it) + (RULES[state.rule].mass || RULES[state.rule].ball ? axes(state).join() : "");
    it.found = it.found && it.found.key === key && it.found.of === it.key ? it.found : { key: key, of: it.key };
    if (!it.found.s) it.found.s = state.rule === "none" ? it.solve(it.z) : certificate(state).s;
    return it.found.s;
  }

  /* The solution of the relaxed program with the multipliers of its rows and
     bounds. */
  function certificate(state) {
    var it = instance(state), key = it.key + state.rule + strength(state, it) + (RULES[state.rule].mass || RULES[state.rule].ball ? axes(state).join() : "");
    if (!it.proof || it.proof.key !== key) it.proof = { key: key, found: regularised(state, it.z) };
    return it.proof.found;
  }

  // ---- one plane of the prediction space, along two coordinates of z

  function clip(poly, n, d) {
    // keeps the part of the polygon with n . p <= d
    var out = [];
    poly.forEach(function (p, i) {
      var q = poly[(i + 1) % poly.length], a = dot(n, p) - d, b = dot(n, q) - d;
      if (a <= 0) out.push(p);
      if ((a < 0 && b > 0) || (a > 0 && b < 0)) out.push([p[0] + ((q[0] - p[0]) * a) / (a - b), p[1] + ((q[1] - p[1]) * a) / (a - b)]);
    });
    return out;
  }

  function holding(w, p) { return p[0] >= w[0] && p[0] <= w[1] && p[1] >= w[2] && p[1] <= w[3]; }

  /* The plane on the axes [a, b] with the rest of z as it is: its window, its
     cells (a cell: the z with one solution, or with the same assets held),
     the feasible set on the two axes, and solve(p) for any point p. With `zoom`
     the window is as many times narrower, around z, or wider; `own` is the
     window that the reader has moved it to. */
  function plane(it, pair, zoom, own) {
    var a = pair[0], b = pair[1], z = [it.z[a], it.z[b]], from = (it.drawn || it).z, start = [from[a], from[b]], truth = [it.truth[a], it.truth[b]], FAR = 1e3 * it.reach;
    var rest = JSON.parse(it.edit || "{}");
    delete rest[a];
    delete rest[b];
    var id = pair.join() + JSON.stringify(rest), key = id + (own ? "own" : zoom && zoom !== 1 ? "x" + zoom : ""), known = it.planes[key];
    function inside(w) { return holding(w, z); }
    if (known && (own ? known.own === own.join() : inside(known.window))) return known;
    function put(p) {
      var full = it.z.slice();
      full[a] = p[0];
      full[b] = p[1];
      return full;
    }
    var out = { pair: pair, put: put, truth: truth, cells: [] }, marks = [start, truth], corner, list, s;

    // a solution as a candidate: its two coordinates and the cost of the rest
    function candidate(s, full) {
      var v = [s[a], s[b]];
      return { v: v, s: s, rest: it.sense * (dot(full, s) - full[a] * v[0] - full[b] * v[1]) + (it.missing ? it.missing(s) : 0) };
    }
    function cost(c, p) { return it.sense * dot(c.v, p) + c.rest; }
    function least(p) { return list.reduce(function (m, c) { return cost(c, p) < cost(m, p) ? c : m; }); }

    if (it.smooth) {
      list = it.lists[id];
      if (!list) {
        var none = it.full(put([-FAR, -FAR]));
        list = { corner: [it.entry(a, none), it.entry(b, none)], mark: [it.entry(a, it.full(put([-FAR, start[1]]))), it.entry(b, it.full(put([start[0], -FAR])))] };
      }
      corner = list.corner;
      marks.push(list.mark);
    } else if (it.edges && !it.free) {
      // the best solution with each edge in or out
      list = it.lists[id] || [];
      if (!list.length) [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(function (v) {
        var full = put([start[0] + (v[0] ? -FAR : FAR), start[1] + (v[1] ? -FAR : FAR)]), c = candidate(it.solve(full), full);
        if (c.v[0] === v[0] && c.v[1] === v[1]) list.push(c);
      });
      var now = least(start).v;
      marks.push([0, 1].map(function (k) {
        var two = list.filter(function (c) { return c.v[1 - k] === now[1 - k]; });
        return two.length < 2 ? start[k] : it.sense * (two[0].v[k] ? two[1].rest - two[0].rest : two[0].rest - two[1].rest);
      }));
    } else {
      list = it.lists[id] || [candidate(it.solve(put(start)), put(start))];
    }

    // the window: the prediction, the truth and where the solution changes; the cells go beyond it
    var mid = [], half = 0;
    [0, 1].forEach(function (k) {
      var xs = marks.map(function (m) { return m[k]; }).filter(function (x) { return Math.abs(x - start[k]) < 1.2 * it.reach; }), far = Math.abs(z[k] - start[k]) * 1.5 + Math.max.apply(null, xs) - Math.min.apply(null, xs);
      mid[k] = (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2;
      half = Math.max(half, (Math.max.apply(null, xs) - Math.min.apply(null, xs)) * 0.75);
      out["far" + k] = far;
    });
    half = Math.max(half, it.edges ? 0.12 * it.reach : 0.5 * it.reach);
    /* The window stays within the values that z can take. */
    function framed() {
      var lo = Math.min(it.range[0], z[0], z[1]), hi = Math.max(it.range[1], z[0], z[1]);
      half = Math.min(half, (hi - lo) / 2);
      mid = mid.map(function (m) { return Math.max(lo + half, Math.min(hi - half, m)); });
      return [mid[0] - half, mid[0] + half, mid[1] - half, mid[1] + half];
    }
    out.window = framed();
    if (!inside(out.window)) {
      // a value set by hand lies outside: the window reaches for it
      half = Math.max(Math.abs(z[0] - mid[0]), Math.abs(z[1] - mid[1])) * 1.15;
      out.window = framed();
    }
    it.lists[id] = list;
    out.wide = half;
    if (zoom && zoom !== 1) {
      if (zoom > 1) mid = [0, 1].map(function (k) { return z[k] + (mid[k] - z[k]) / zoom; });
      half /= zoom;
      out.window = framed();
    }
    if (own) {
      half = (own[1] - own[0]) / 2;
      out.window = own.slice(0, 4);
      out.own = own.join();
    }
    out.id = id;
    out.from = own ? own.slice(4) : [out.window[0], out.window[2]];
    var m = 0.2 * half, w = out.window, frame = [[w[0] - m, w[2] - m], [w[1] + m, w[2] - m], [w[1] + m, w[3] + m], [w[0] - m, w[3] + m]];

    if (it.smooth) {
      out.solve = function (p) { return it.full(put(p)).s; };
      var left = Math.min(w[0] - m, corner[0]), base = Math.min(w[2] - m, corner[1]), curves = list.curves = list.curves || {}, k;
      // where the second asset comes in, over the share of the first, and the other way round; a point that is known stays
      function curve(i, end) {
        var out = [], step = Math.max(half / 5, (end - corner[i]) / 60), k = 0, x, name;
        do {
          x = corner[i] + k++ * step;
          name = i + ":" + x.toPrecision(9);
          if (!curves[name]) curves[name] = i ? [it.entry(a, it.full(put([-FAR, x]))), x] : [x, it.entry(b, it.full(put([x, -FAR])))];
          out.push(curves[name]);
        } while (x < end);
        return out;
      }
      var low = curve(0, w[1] + m), side = curve(1, w[3] + m), N = low.length - 1, L = side.length - 1, right = low[N][0], top = side[L][1];
      var edge = [];
      for (k = 0; k <= 8; k++) edge.push([right, low[N][1] + ((top - low[N][1]) * k) / 8]);
      for (k = 1; k <= 8; k++) edge.push([right + ((side[L][0] - right) * k) / 8, top]);
      out.cells = [
        { name: "neither", poly: [[left, base], [corner[0], base], corner, [left, corner[1]]] },
        { name: "1 only", poly: [[corner[0], base], [right, base]].concat(low.slice().reverse()) },
        { name: "2 only", poly: [[left, corner[1]]].concat(side, [[left, top]]) },
        { name: "both", poly: low.concat(edge, side.slice().reverse()) },
      ];
      // the largest share in the window, for the scale of the decision space and the colours
      out.most = [[0, 2], [1, 2], [0, 3], [1, 3]].reduce(function (m, k) {
        s = out.solve([w[k[0]], w[k[1]]]);
        return Math.max(m, s[a], s[b]);
      }, 1e-3);
      if (own || (zoom && zoom !== 1)) out.most = plane(it, pair).most;
      // the feasible set on the two axes: its farthest point in each direction
      out.shadow = list.shadow;
      if (!out.shadow) out.shadow = list.shadow = [[0, 0]];
      for (k = 0; k <= 16 && out.shadow.length < 18; k++) {
        var aim = filled(it.z.length, it.gamma ? 0 : -1), turn = (k * Math.PI) / 32;
        aim[a] = Math.cos(turn) + 1e-6;
        aim[b] = Math.sin(turn) + 1e-6;
        s = it.gamma ? it.solve(aim) : aim.map(function (_, i) { return +(i === (k <= 8 ? a : b)); });
        out.shadow.push([s[a], s[b]]);
      }
      return (it.planes[key] = out);
    }

    /* The cells of a linear program: where each candidate is the best. An
       unknown solution at a corner of a cell becomes a candidate too. */
    function cells() {
      return list.map(function (c) {
        var poly = frame;
        list.forEach(function (d) {
          if (d !== c && poly.length) poly = clip(poly, scaled(minus(c.v, d.v), it.sense), d.rest - c.rest);
        });
        return { poly: poly, v: c.v, s: c.s, name: "(" + c.v.map(function (x) { return String(round(x, 2)); }).join(", ") + ")" };
      }).filter(function (c) { return c.poly.length > 2; });
    }
    if (!it.edges || it.free) {
      var asked = list.asked = list.asked || {}, queue = frame.concat([start, truth]);
      for (var pass = 0; queue.length && pass < 400; pass++) {
        var p = queue.pop(), id = p.map(function (x) { return x.toFixed(6); }).join();
        if (!asked[id]) {
          asked[id] = true;
          var full = put(p), c = candidate(it.solve(full), full);
          if (cost(c, p) < cost(least(p), p) - (it.free ? 1e-3 * it.reach : 1e-8)) list.push(c);
        }
        if (!queue.length) {
          cells().forEach(function (cell) { queue = queue.concat(cell.poly); });
          queue = queue.filter(function (p) { return !asked[p.map(function (x) { return x.toFixed(6); }).join()]; });
        }
      }
    }
    out.solve = function (p) { return least(p).s; };
    out.cells = cells().filter(function (c) {
      // only those that reach into the window
      var poly = c.poly;
      [[[-1, 0], -w[0]], [[1, 0], w[1]], [[0, -1], -w[2]], [[0, 1], w[3]]].forEach(function (side) { if (poly.length) poly = clip(poly, side[0], side[1]); });
      c.seen = poly;
      return poly.length > 2;
    });
    out.most = 1;
    // the pairs that the rows at the two axes leave, with nothing else taken; on a graph the corners that a decision has
    var corners = [[0, 0], [1, 0], [1, 1], [0, 1]];
    out.shadow = it.edges && !it.free ? corners.filter(function (v) { return list.some(function (c) { return c.v[0] === v[0] && c.v[1] === v[1]; }); }) : it.table.reduce(function (poly, r) {
      var g = onto(r, pair);
      return g[0] || g[1] ? clip(poly, g, r.high) : poly;
    }, corners);
    return (it.planes[key] = out);
  }

  // the entries of a row on the coordinates `on`
  function onto(r, on) { return on.map(function (i) { var k = r.row.at.indexOf(i); return k < 0 ? 0 : r.row.v[k]; }); }

  // ---- convex bodies in three coordinates, as lists of flat faces

  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function middle(points) { return scaled(points.reduce(plus), 1 / points.length); }
  // the points of a flat face, each once, in their order around its middle
  function ordered(points, n) {
    points = points.filter(function (p, i) { return !points.slice(0, i).some(function (q) { return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 1e-7; }); });
    if (points.length < 3) return points;
    var c = middle(points), u = unit(minus(points[0], c)), v = cross(unit(n), u);
    function turn(p) { return Math.atan2(dot(minus(p, c), v), dot(minus(p, c), u)); }
    return points.sort(function (p, q) { return turn(p) - turn(q); });
  }
  function cube(m) {
    var out = [];
    [0, 1, 2].forEach(function (k) {
      [0, m].forEach(function (v) {
        out.push([[0, 0], [m, 0], [m, m], [0, m]].map(function (c) {
          var p = [v, v, v];
          p[(k + 1) % 3] = c[0];
          p[(k + 2) % 3] = c[1];
          return p;
        }));
      });
    });
    return out;
  }
  // the part of a body with n . p <= d, closed by a new face
  function carved(faces, n, d) {
    var out = [], rim = [], cut = false, e = 1e-9 * Math.max(1, Math.abs(d));
    faces.forEach(function (face) {
      var kept = [];
      face.forEach(function (p, i) {
        var q = face[(i + 1) % face.length], a = dot(n, p) - d, b = dot(n, q) - d;
        if (a > e) cut = true;
        else kept.push(p);
        if (Math.abs(a) <= e) rim.push(p);
        if ((a < -e && b > e) || (a > e && b < -e)) {
          var r = plus(p, scaled(minus(q, p), a / (a - b)));
          kept.push(r);
          rim.push(r);
        }
      });
      if (kept.length > 2) out.push(kept);
    });
    if (!cut) return faces;
    rim = ordered(rim, n);
    return rim.length > 2 ? out.concat([rim]) : out;
  }
  // the smallest convex body that holds a few points
  function hull(points) {
    var faces = {}, found;
    points.forEach(function (p, i) {
      points.slice(i + 1).forEach(function (q, j) {
        points.slice(i + j + 2).forEach(function (r) {
          var n = cross(minus(q, p), minus(r, p));
          if (dot(n, n) < 1e-12) return;
          var side = points.map(function (x) { return dot(n, minus(x, p)); });
          if (Math.max.apply(null, side) > 1e-9 && Math.min.apply(null, side) < -1e-9) return;
          var on = points.filter(function (_, k) { return Math.abs(side[k]) <= 1e-9; });
          faces[on.join(";")] = ordered(on, n);
        });
      });
    });
    found = Object.keys(faces).map(function (k) { return faces[k]; });
    return found.length ? found : points.length > 1 ? [points] : [];
  }

  /* The feasible set on three coordinates: every triple that some allowed
     decision has, up to m on each. `loose` is the TSP with the subtour
     rows that were generated alone. */
  function feasible(it, on, m, loose) {
    var key = [on, m, loose].join(), faces = cube(m);
    if (it.bodies[key]) return it.bodies[key];
    if (it.edges && !it.free) {
      var ends = on.map(function (i) { return it.edges[i]; }), nodes = ends[0].concat(ends[1], ends[2]).filter(function (v, i, all) { return all.indexOf(v) === i; });
      if (it.degree === 2) {
        // any three edges are in some tour, but for the sides of a triangle and three at one country
        var star = nodes.some(function (v) { return ends.every(function (e) { return e.indexOf(v) >= 0; }); });
        if (star || (nodes.length === 3 && (!loose || it.parts.some(function (r) { return r.part.length === 3 && nodes.every(function (v) { return r.part.indexOf(v) >= 0; }); })))) faces = carved(faces, [1, 1, 1], 2);
      } else {
        var corners = [], far = 1e3 * it.reach;
        for (var c = 0; c < 8; c++) {
          var v = [c & 1, (c >> 1) & 1, c >> 2], z = it.z.slice();
          on.forEach(function (i, k) { z[i] = v[k] ? -far : far; });
          var s = it.solve(z);
          if (on.every(function (i, k) { return s[i] === v[k]; })) corners.push(v);
        }
        faces = hull(corners);
      }
    } else it.table.forEach(function (r) {
      if (r.row) {
        var g = onto(r, on);
        if (g[0] || g[1] || g[2]) faces = carved(faces, g, r.high);
        return;
      }
      // the cap on the risk: the farthest that a decision goes in each direction
      for (var a = 0; a <= 8; a++) for (var b = 0; a + b <= 8; b++) {
        var d = unit([a, b, 8 - a - b]), aim = zeros(it.z.length);
        on.forEach(function (i, k) { aim[i] = d[k] + 1e-6; });
        var best = it.solve(aim);
        faces = carved(faces, d, dot(d, on.map(function (i) { return best[i]; })));
      }
    });
    return (it.bodies[key] = faces);
  }

  // ---- the solution and the metric over the window

  /* Values known with their slopes on an even N x N grid, between them by
     cubic pieces. `at` gives [value 1, value 2] at (u, v) in [0, 1]. */
  function smoothly(N, nodes) {
    function bend(t) { return [(1 + 2 * t) * (1 - t) * (1 - t), t * (1 - t) * (1 - t), t * t * (3 - 2 * t), t * t * (t - 1)]; }
    return function (u, v) {
      u = Math.max(0, Math.min(1, u)) * (N - 1);
      v = Math.max(0, Math.min(1, v)) * (N - 1);
      var i = Math.min(N - 2, Math.floor(u)), j = Math.min(N - 2, Math.floor(v)), p = bend(u - i), q = bend(v - j);
      function part(k) {
        function e(a, b, f) { return nodes[(j + b) * N + i + a][f + k]; }
        return p[0] * q[0] * e(0, 0, 0) + p[2] * q[0] * e(1, 0, 0) + p[0] * q[2] * e(0, 1, 0) + p[2] * q[2] * e(1, 1, 0) +
          p[1] * q[0] * e(0, 0, 2) + p[3] * q[0] * e(1, 0, 2) + p[1] * q[2] * e(0, 1, 2) + p[3] * q[2] * e(1, 1, 2) +
          p[0] * q[1] * e(0, 0, 4) + p[2] * q[1] * e(1, 0, 4) + p[0] * q[3] * e(0, 1, 4) + p[2] * q[3] * e(1, 1, 4);
      }
      return [part(0), part(1)];
    };
  }

  /* The solution on the two axes as a function of the point z of the plane,
     of the program with its regulariser. Where the program is linear it is
     constant in each cell; else it is solved on a grid, with its slopes: a
     coarser one when `quick`, while a slider moves. While a map moves, a point
     that comes into view is first taken from its nearest neighbour. */
  function field(state, cut, quick) {
    var it = instance(state), w = cut.window, tau = strength(state, it), rough = quick && !!cut.own, key = state.rule + tau + !!(quick && !rough);
    cut.fields = cut.fields || {};
    if (cut.fields[key]) return cut.fields[key];
    if (state.rule === "none" && !it.smooth) {
      return (cut.fields[key] = { plates: true, at: function (p) { var s = cut.solve(p); return [s[cut.pair[0]], s[cut.pair[1]]]; } });
    }
    if (rough) quick = false;
    var N = it.digits ? (quick ? 3 : 5) : it.z.length > 500 || it.smooth ? (quick ? 4 : 7) : 9, nodes = [], i, j, wide = (w[1] - w[0]) / (N - 1), first = [0, 1].map(function (k) { return Math.floor((w[2 * k] - cut.from[k]) / wide + 1e-6); });
    var grid = [cut.id, key, cut.from[0], cut.from[1], wide].join(), kept = it.grids[grid] = it.grids[grid] || {}, from = [0, 1].map(function (k) { return cut.from[k] + first[k] * wide; });
    if ([0, 1].some(function (k) { return from[k] + (N - 1) * wide < w[2 * k + 1] - 1e-6 * wide; })) N++;
    for (j = 0; j < N; j++) for (i = 0; i < N; i++) {
      var name = (first[0] + i) + "," + (first[1] + j);
      if (!kept[name] && rough) {
        var near = null, far = Infinity;
        Object.keys(kept).forEach(function (k) {
          var at = k.split(","), d = [first[0] + i - at[0], first[1] + j - at[1]], size = Math.hypot(d[0], d[1]);
          if (size < far) {
            far = size;
            near = [kept[k], d];
          }
        });
        if (near) {
          var v = near[0], by = near[1];
          nodes.push([v[0] + v[2] * by[0] + v[4] * by[1], v[1] + v[3] * by[0] + v[5] * by[1], v[2], v[3], v[4], v[5]]);
          continue;
        }
      }
      if (!kept[name]) {
        var found = regularised(state, cut.put([from[0] + i * wide, from[1] + j * wide]), { loose: true, pair: cut.pair }), d = found.slope, g = it.sense * wide;
        kept[name] = [found.s[cut.pair[0]], found.s[cut.pair[1]], g * d[0][0], g * d[0][1], g * d[1][0], g * d[1][1]];
      }
      nodes.push(kept[name]);
    }
    var known = smoothly(N, nodes), across = (N - 1) * wide;
    return (cut.fields[rough ? "rough" : key] = { at: function (p) {
      return known((p[0] - from[0]) / across, (p[1] - from[1]) / across).map(function (v) { return Math.max(0, Math.min(it.box ? 1 : Infinity, v)); });
    } });
  }

  /* 1 / M of a coordinate k of the pair where the solution is s, for M the
     identity, diag(1, 3), the curvature H_R, or the curvature of the rule
     `kind`. The curvatures are taken at no less than `least` from 0 and from
     1, where some grow without end. */
  function inverse(kind, s, k, rule, tau, least) {
    if (kind === "identity") return 1;
    if (kind === "skew") return k === 1 ? 1 / 3 : 1;
    var r = RULES[kind === "hessian" ? rule : kind];
    return 1 / (r.d2(Math.hypot(least, s), Math.hypot(least, 1 - s)) * (kind === "hessian" ? tau * (r.mass && k === 1 ? r.mass : 1) : 1));
  }

  /* The spherical rule: at p, with the prices that the constraints have at z,
     the parts of the total that s_1, s_2 and s_0 take. The entropy gives
     log(s_k / s_0) = -(z_k + price) / tau. */
  function shares(state, cut, tau) {
    var it = instance(state), s = solution(state), z = it.z, whole = it.box ? 2 : 1, at = cut.pair.map(function (a) { return Math.log(s[a] / Math.max(1e-12, whole - s[cut.pair[0]] - s[cut.pair[1]])); });
    return function (p) {
      var e = cut.pair.map(function (a, k) { return at[k] - (it.sense * (p[k] - z[a])) / tau; }), top = Math.max(0, e[0], e[1]), part = [Math.exp(e[0] - top), Math.exp(e[1] - top), Math.exp(-top)], all = part[0] + part[1] + part[2];
      return scaled(part, 1 / all);
    };
  }

  // its metric [g_11, g_22, g_12] where the parts are v
  function sphere(v) { return [v[0] * (v[1] + v[2]), v[1] * (v[0] + v[2]), -v[0] * v[1]]; }

  /* The metric of the prediction space over the window. M gives a step dz the
     length sqrt(dz' M^-1 dz), with M taken at the solution of each z. It is
     kept on a grid of NET x NET points that reaches EDGE beyond the window;
     height() says how long a step is at a point, from 0 to 1. */
  var NET = 81, EDGE = 0.15;
  function sheet(state, cut, kind, quick) {
    var it = instance(state), w = cut.window, tau = strength(state, it), key = [kind, state.rule, tau, !!quick].join();
    cut.sheets = cut.sheets || {};
    // the globe turns with z: only the last one is kept
    if (kind === "hessian" && RULES[state.rule].ball) {
      key = "ball";
      if (cut.sheets.ball && cut.sheets.ball.of !== [it.key, state.rule, tau, !!quick].join()) delete cut.sheets.ball;
    }
    if (cut.sheets[key]) return cut.sheets[key];
    var f = field(state, cut, quick), ball = kind === "hessian" && RULES[state.rule].ball && shares(state, cut, tau), least = 0.1 * cut.most, n = NET, g = [0, 1, 2].map(function () { return new Float64Array(n * n); }), high = new Float64Array(n * n), seen = [new Float64Array(n * n), new Float64Array(n * n)], top = 0, low = 1, i, j, k;
    var from = [w[0] - EDGE * (w[1] - w[0]), w[2] - EDGE * (w[3] - w[2])], step = [((1 + 2 * EDGE) * (w[1] - w[0])) / (n - 1), ((1 + 2 * EDGE) * (w[3] - w[2])) / (n - 1)];
    for (j = 0; j < n; j++) for (i = 0; i < n; i++) {
      var s = f.at([from[0] + i * step[0], from[1] + j * step[1]]);
      for (k = 0; k < 2; k++) {
        seen[k][j * n + i] = s[k];
        if (!ball) g[k][j * n + i] = inverse(kind, s[k], k, state.rule, tau, least);
      }
      if (ball) {
        var v = ball([from[0] + i * step[0], from[1] + j * step[1]]);
        sphere(v).forEach(function (x, k) { g[k][j * n + i] = x; });
      }
    }
    var most = Math.max(Math.max.apply(null, g[0]), Math.max.apply(null, g[1]));
    for (k = 0; k < n * n; k++) {
      g[0][k] /= most;
      g[1][k] /= most;
      g[2][k] /= most;
      high[k] = (Math.sqrt(g[0][k]) + Math.sqrt(g[1][k])) / 2;
      top = Math.max(top, high[k]);
      low = Math.min(low, high[k]);
    }
    var out = { plates: f.plates, at: f.at, images: {}, flat: top - low < 1e-6, grid: { n: n, from: from, step: step, metric: g } };
    if (ball) {
      out.of = [it.key, state.rule, tau, !!quick].join();
      out.images = f.images = f.images || {};
      // the place of p on a sphere of radius 1
      out.globe = function (p) { return ball(p).map(Math.sqrt); };
    }
    // the metric over a region where the solution on the two axes is v
    out.size = function (v) { return v.map(function (x, k) { return inverse(kind, x, k, state.rule, tau, least) / most; }); };
    out.read = function (values, p) {
      var u = Math.max(0, Math.min(n - 1.001, (p[0] - from[0]) / step[0])), v = Math.max(0, Math.min(n - 1.001, (p[1] - from[1]) / step[1])), i = Math.floor(u), j = Math.floor(v), q = j * n + i;
      u -= i;
      v -= j;
      return (1 - v) * ((1 - u) * values[q] + u * values[q + 1]) + v * ((1 - u) * values[q + n] + u * values[q + n + 1]);
    };
    // the solution of p on the two axes, as kept on the grid
    out.s = function (p) { return [out.read(seen[0], p), out.read(seen[1], p)]; };
    out.height = function (p) { return out.flat ? 0.3 : (out.read(high, p) - low) / (top - low); };
    return (cut.sheets[key] = out);
  }

  /* The grid over the window: lines that stand one step of the metric apart, so
     in the space's own measure all its cells are of one size, and on the axes
     of z they are small where a step of z counts much. Where the metric is
     constant, over the window or over each region of one solution, they are
     straight; on the globe they are its meridians and parallels; and else the
     length along z_1 and along z_2 is summed over the sheet's grid, from a
     line that stays with the axes. As pieces [p, q]. */
  var CELLS = 12;
  function grid(s, cut) {
    if (s.lines) return s.lines;
    var w = cut.window, g = s.grid.metric, n = s.grid.n, from = s.grid.from, step = s.grid.step, out = [], i, j;
    function at(i, j) { return [from[0] + i * step[0], from[1] + j * step[1]]; }
    var all = [at(0, 0), at(n - 1, 0), at(n - 1, n - 1), at(0, n - 1)], mean = 0;
    for (i = 0; i < n * n; i++) mean += Math.sqrt(Math.max(0, g[0][i] * g[1][i] - g[2][i] * g[2][i])) / (n * n);
    var each = Math.sqrt(mean) * nice((w[1] - w[0]) / CELLS);

    if (s.flat || s.plates) {
      (s.flat ? [{ poly: all, size: [g[0][0], g[1][0]] }] : cut.cells.map(function (c) { return { poly: c.poly, size: s.size(c.v) }; })).forEach(function (c) {
        [0, 1].forEach(function (k) {
          var gap = each / Math.sqrt(c.size[k]), xs = c.poly.map(function (p) { return p[k]; }), last = Math.min(all[2][k], Math.max.apply(null, xs));
          for (var m = Math.ceil(Math.max(all[0][k], Math.min.apply(null, xs)) / gap); m * gap <= last; m++) {
            // where the line meets the sides of the region
            var ends = [];
            c.poly.forEach(function (p, i) {
              var q = c.poly[(i + 1) % c.poly.length], t = (m * gap - p[k]) / (q[k] - p[k]);
              if (t >= 0 && t < 1) ends.push(mix(p, q, t));
            });
            if (ends.length === 2) out.push(ends);
          }
        });
      });
      return (s.lines = out);
    }

    var lengths = [new Float64Array(n * n), new Float64Array(n * n)], gap = each;
    if (s.globe) {
      var f = facing(s, w), most = 0;
      for (j = 0; j < n; j++) for (i = 0; i < n; i++) {
        var v = s.globe(at(i, j)), a = [Math.atan2(dot(v, f.side), dot(v, f.front)), Math.asin(dot(v, f.up))];
        [0, 1].forEach(function (k) {
          lengths[k][j * n + i] = (a[k] * 180) / Math.PI;
          most = Math.max(most, Math.abs(lengths[k][j * n + i]));
        });
      }
      // a part of 30 degrees, as the rest of the globe is drawn every 30
      gap = [1, 2, 3, 5, 7.5, 10].reduce(function (m, d) { return Math.abs(d - most / 6) < Math.abs(m - most / 6) ? d : m; });
    } else [0, 1].forEach(function (k) {
      var by = k ? n : 1, zero = Math.max(0, Math.min(n - 1, Math.round((cut.truth[k] - from[k]) / step[k])));
      for (var r = 0; r < n; r++) {
        var first = k ? r : r * n, c;
        for (c = 1; c < n; c++) lengths[k][first + c * by] = lengths[k][first + (c - 1) * by] + (step[k] * (Math.sqrt(g[k][first + c * by]) + Math.sqrt(g[k][first + (c - 1) * by]))) / 2;
        var base = lengths[k][first + zero * by];
        for (c = 0; c < n; c++) lengths[k][first + c * by] -= base;
      }
    });
    // through each square of the sheet's grid, the lines at the multiples of the gap
    lengths.forEach(function (u) {
      for (j = 0; j < n - 1; j++) for (i = 0; i < n - 1; i++) {
        var around = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], v = around.map(function (p) { return u[p[1] * n + p[0]] / gap; }), top = Math.max.apply(null, v);
        for (var m = Math.ceil(Math.min.apply(null, v)); m < top; m++) {
          var ends = [];
          around.forEach(function (p, e) {
            var q = around[(e + 1) % 4], x = v[e], y = v[(e + 1) % 4];
            if (x < m !== y < m) ends.push(mix(at(p[0], p[1]), at(q[0], q[1]), (m - x) / (y - x)));
          });
          for (var e = 0; e + 1 < ends.length; e += 2) out.push([ends[e], ends[e + 1]]);
        }
      }
    });
    return (s.lines = out);
  }
  // the nearest of 1, 2, 2.5 and 5 times a power of ten
  function nice(x) {
    var ten = Math.pow(10, Math.floor(Math.log10(x)));
    return ten * [1, 2, 2.5, 5, 10].reduce(function (m, d) { return Math.abs(d - x / ten) < Math.abs(m - x / ten) ? d : m; });
  }

  /* The side of the globe that faces the reader before it is turned: the
     middle of the window, with z_2 up and z_1 to the right. */
  function facing(s, w) {
    var c = [(w[0] + w[1]) / 2, (w[2] + w[3]) / 2], e = 1e-3 * (w[1] - w[0]), front = s.globe(c), up;
    function across(p, taken) {
      // where z is so far out that the globe's place no longer changes with it, any direction along the globe will do
      return [minus(s.globe(p), front), [0, 1, 0], [1, 0, 0], [0, 0, 1]].map(function (d) {
        taken.forEach(function (t) { d = minus(d, scaled(t, dot(d, t))); });
        return d;
      }).filter(function (d) { return dot(d, d) > 1e-20; }).map(unit)[0];
    }
    up = across([c[0], c[1] + e], [front]);
    return { front: front, up: up, side: across([c[0] + e, c[1]], [front, up]) };
  }

  /* Where p lies on the drawing of the globe, and how near: the middle of the
     window stays in the middle, and faces the reader until it is turned.
     on.sphere does the same for a direction from the globe's centre, given
     to the right, up and to the reader, and says whether it is in front. */
  function globe(s, w, turn, middle, wide) {
    var a = ((turn[0] - START.view[0]) * Math.PI) / 180, b = ((turn[1] - START.view[1]) * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    var f = facing(s, w);
    function local(p) { var v = s.globe(p); return [dot(v, f.side), dot(v, f.up), dot(v, f.front)]; }
    var far = [[0, 2], [1, 2], [0, 3], [1, 3]].reduce(function (m, k) { var v = local([w[k[0]], w[k[1]]]); return Math.max(m, Math.hypot(v[0], v[1])); }, 0), size = far > 0.55 ? 0.66 : Math.min(5, 0.6 / far);
    // the place of a turned direction, seen from `eye`
    var eye = [sa, ca * sb, EYE / size + ca * cb];
    function seen(v) {
      var near = EYE / (EYE - size * (v[2] - ca * cb));
      return [middle[0] + wide * size * (v[0] - eye[0]) * near, middle[1] - wide * size * (v[1] - eye[1]) * near, near, dot(v, eye) - 1];
    }
    function sphere(v) {
      var d = v[2] * ca - v[0] * sa;
      return seen([v[0] * ca + v[2] * sa, v[1] * cb + d * sb, d * cb - v[1] * sb]);
    }
    function on(p) { return sphere(local(p)); }
    on.sphere = sphere;
    // the edge of the globe as the reader sees it: where the lines of sight touch it
    on.limb = function () {
      var l = Math.sqrt(dot(eye, eye)), n = scaled(eye, 1 / l), u = unit([n[2], 0, -n[0]]), v = [n[1] * u[2], n[2] * u[0] - n[0] * u[2], -n[1] * u[0]], r = Math.sqrt(1 - 1 / (l * l)), out = [];
      for (var i = 0; i < 120; i++) out.push(seen([0, 1, 2].map(function (k) { return n[k] / l + r * (Math.cos((i * Math.PI) / 60) * u[k] + Math.sin((i * Math.PI) / 60) * v[k]); })));
      return out;
    };
    return on;
  }

  /* The sheet as a surface over the window w, seen in perspective: it stands
     as high as a step of z is long. `turn` = [degrees around, degrees of tilt
     from above]; the middle of the floor is drawn at `middle`, and the window
     is `wide` units across. */
  var TALL = 0.42, LOW = 0.07, EYE = 3.2;
  function relief(s, w, turn, middle, wide) {
    var a = (turn[0] * Math.PI) / 180, b = (turn[1] * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    var side = w[1] - w[0], half = 0.5 * (LOW + TALL);
    // the place on the drawing of p at the height h, and how near it is
    function see(p, h) {
      var u = (p[0] - w[0]) / side - 0.5, v = (p[1] - w[2]) / side - 0.5, x = u * ca - v * sa, y = u * sa + v * ca, near = EYE / (EYE + y * sb - (h - half) * cb);
      return [middle[0] + wide * x * near, middle[1] - wide * (y * cb + (h - half) * sb) * near, near];
    }
    var on = s.globe ? globe(s, w, turn, middle, wide) : function (p) { return see(p, LOW + TALL * s.height(p)); }, out = { see: see, on: on };

    /* Draws the surface on the rectangle `at` with `fine` dots a unit, in
       the colours of `texture`, n x n of them over the window. Keeps for each
       dot how near the surface is and which z it shows. */
    out.draw = function (at, fine, texture, n) {
      var G = 80, cols = Math.round(at[2] * fine), rows = Math.round(at[3] * fine), near = new Float32Array(cols * rows), where = new Float32Array(2 * cols * rows), points = [], i, j;
      for (j = 0; j <= G; j++) for (i = 0; i <= G; i++) {
        var q = on([w[0] + (side * i) / G, w[2] + (side * j) / G]);
        points.push([(q[0] - at[0]) * fine, (q[1] - at[1]) * fine, q[2], i / G, j / G]);
      }
      function fill(p, q, r) {
        var area = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
        if (Math.abs(area) < 1e-9) return;
        var left = Math.max(0, Math.ceil(Math.min(p[0], q[0], r[0]) - 0.5)), right = Math.min(cols - 1, Math.floor(Math.max(p[0], q[0], r[0]) - 0.5)), top = Math.max(0, Math.ceil(Math.min(p[1], q[1], r[1]) - 0.5)), foot = Math.min(rows - 1, Math.floor(Math.max(p[1], q[1], r[1]) - 0.5));
        for (var y = top; y <= foot; y++) for (var x = left; x <= right; x++) {
          var l = ((q[0] - x - 0.5) * (r[1] - y - 0.5) - (q[1] - y - 0.5) * (r[0] - x - 0.5)) / area, m = ((r[0] - x - 0.5) * (p[1] - y - 0.5) - (r[1] - y - 0.5) * (p[0] - x - 0.5)) / area, o = 1 - l - m;
          if (l < -1e-4 || m < -1e-4 || o < -1e-4) continue;
          var k = y * cols + x, close = l * p[2] + m * q[2] + o * r[2];
          if (close <= near[k]) continue;
          near[k] = close;
          where[2 * k] = l * p[3] + m * q[3] + o * r[3];
          where[2 * k + 1] = l * p[4] + m * q[4] + o * r[4];
        }
      }
      for (j = 0; j < G; j++) for (i = 0; i < G; i++) {
        var c = j * (G + 1) + i;
        fill(points[c], points[c + 1], points[c + G + 2]);
        fill(points[c], points[c + G + 2], points[c + G + 1]);
      }
      var canvas = document.createElement("canvas"), brush, data;
      canvas.width = cols;
      canvas.height = rows;
      brush = canvas.getContext("2d");
      data = brush.createImageData(cols, rows);
      for (var k = 0; k < cols * rows; k++) if (near[k]) {
        var tu = Math.max(0, Math.min(n - 1.001, where[2 * k] * n - 0.5)), tv = Math.max(0, Math.min(n - 1.001, where[2 * k + 1] * n - 0.5)), iu = Math.floor(tu), iv = Math.floor(tv), t = 3 * (iv * n + iu);
        tu -= iu;
        tv -= iv;
        for (c = 0; c < 3; c++) data.data[4 * k + c] = (1 - tv) * ((1 - tu) * texture[t + c] + tu * texture[t + 3 + c]) + tv * ((1 - tu) * texture[t + 3 * n + c] + tu * texture[t + 3 * n + 3 + c]);
        data.data[4 * k + 3] = 255;
      }
      brush.putImageData(data, 0, 0);
      function dot(q) { return [Math.floor((q[0] - at[0]) * fine), Math.floor((q[1] - at[1]) * fine)]; }
      // the z that the surface shows at a place of the drawing
      out.back = function (q) {
        var d = dot(q), k = d[1] * cols + d[0];
        return d[0] >= 0 && d[1] >= 0 && d[0] < cols && d[1] < rows && near[k] ? [w[0] + side * where[2 * k], w[2] + side * where[2 * k + 1]] : null;
      };
      // whether the surface hides the point q = [x, y, near]
      out.hides = function (q) {
        var d = dot(q), least = 9;
        for (var y = d[1] - 1; y <= d[1] + 1; y++) for (var x = d[0] - 1; x <= d[0] + 1; x++) least = Math.min(least, x < 0 || y < 0 || x >= cols || y >= rows ? 0 : near[y * cols + x]);
        return q[2] < least - 0.006;
      };
      return canvas.toDataURL();
    };
    return out;
  }

  /* The part of the line from p to q inside the window w. */
  function within(p, q, w) {
    var from = 0, to = 1, ok = true;
    [0, 1].forEach(function (k) {
      var d = q[k] - p[k];
      [[w[2 * k] - p[k], 1], [w[2 * k + 1] - p[k], -1]].forEach(function (side) {
        if (Math.abs(d) < 1e-15) {
          if (side[0] * side[1] > 0) ok = false;
        } else if (d * side[1] > 0) from = Math.max(from, side[0] / d);
        else to = Math.min(to, side[0] / d);
      });
    });
    return ok && from < to ? [mix(p, q, from), mix(p, q, to)] : null;
  }

  // ---- the surrogate Jacobian, for all coordinates

  /* J = (M + F' G F)^-1 M P, for rows [[f, g], ...] other than bounds and
     bounds with g per coordinate, g = w / (1 - w) and Infinity for a strict
     one. N = 1 / M and P are diagonal. move(x) is the part of a move x that
     stays, J P^-1 x, and back(v) = J' v. */
  function surrogate(N, P, rows, bounds) {
    var e = N.map(function (n, i) { return 1 / (1 + (bounds[i] ? bounds[i] * n : 0)); }), D = N.map(function (n, i) { return n * e[i]; });
    rows = rows.filter(function (r) { return r[1] > 0; });
    var L = rows.length && factor(gram(columns(rows.map(function (r) { return r[0]; }), N.length), D, rows.map(function (r) { return 1 / r[1]; })));
    // F' C^-1 F v
    function across(v) {
      var out = zeros(N.length);
      if (!L) return out;
      var y = solved(L, rows.map(function (r) { return along(r[0], v); }));
      rows.forEach(function (r, k) { spread(r[0], y[k], out); });
      return out;
    }
    return {
      move: function (x) {
        var v = x.map(function (x, i) { return e[i] * x; }), r = across(v);
        return v.map(function (x, i) { return x - D[i] * r[i]; });
      },
      back: function (g) {
        var r = across(g.map(function (x, i) { return D[i] * x; }));
        return g.map(function (x, i) { return P[i] * e[i] * (x - r[i]); });
      },
    };
  }

  // ---- drawings

  /* A filled shape in the colour `tone`. */
  function tint(shape, tone, opacity) {
    shape.style.fill = tone;
    shape.style.fillOpacity = opacity;
    return shape;
  }

  /* A world map (Mercator) in a box of width w: the land, and where a
     longitude and latitude lies. Its left edge is in the Bering Strait. */
  var NORTH = mercator(77), SOUTH = mercator(-56);
  function mercator(lat) { return Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)); }
  function world(pen, x, y, w) {
    var h = (w * (NORTH - SOUTH)) / (2 * Math.PI), view = pen.window(x, y, w, h);
    function px(lon, lat) {
      return [x + (((lon + 169 + 720) % 360) / 360) * w, y + ((NORTH - mercator(Math.max(-80, Math.min(84, lat)))) / (NORTH - SOUTH)) * h];
    }
    pen.rect(x, y, w, h, "w-sea");
    pen.svg.insertBefore(pen.svg.lastChild, view.svg);
    view.path(LAND.map(function (ring) {
      var d = "", i;
      for (i = 0; i < ring.length; i += 2) {
        d += (i ? "L" : "M") + (x + ((ring[i] + 169) / 360) * w).toFixed(1) + " " +
          (y + ((NORTH - mercator(Math.min(84, ring[i + 1]))) / (NORTH - SOUTH)) * h).toFixed(1);
      }
      return d + "Z";
    }).join(""), "w-land");
    return { px: px, view: view, height: h, width: w, left: x };
  }

  /* Longitude and latitude of a position given in three coordinates. */
  function place(p) {
    return [(Math.atan2(p[1], p[0]) * 180) / Math.PI, (Math.asin(p[2] / Math.sqrt(dot(p, p))) * 180) / Math.PI];
  }

  /* The shortest way over the globe between two positions, on a map; it
     leaves the map on one side and comes back on the other. */
  function route(map, p, q, cls) {
    var d = "", last = null, i, t, at;
    for (i = 0; i <= 24; i++) {
      t = i / 24;
      at = map.px.apply(null, place(unit([0, 1, 2].map(function (k) { return unit(p)[k] * (1 - t) + unit(q)[k] * t; }))));
      d += (last === null || Math.abs(at[0] - last) > map.width / 2 ? "M" : "L") + at[0].toFixed(1) + " " + at[1].toFixed(1);
      last = at[0];
    }
    return map.view.path(d, cls);
  }

  /* The predicted positions on the world map: joined in pairs, or by a tour. */
  function atlas(pen, x, y, w, it, tour) {
    var map = world(pen, x, y, w), at = it.at;
    if (tour) tour.forEach(function (i, k) {
      var j = tour[(k + 1) % tour.length], e = it.index[i * SIZE + j];
      route(map, at[i], at[j], "w-tour");
      pen.tip(route(map, at[i], at[j], "w-touch"), it.name(e) + "\n\\(s = 1\\), \\(z = " + it.z[e].toFixed(3) + "\\)");
    });
    else at.forEach(function (p, i) { at.slice(i + 1).forEach(function (q) { route(map, p, q, "w-pairs"); }); });
    at.forEach(function (p, i) {
      var q = map.px.apply(null, place(p));
      map.view.circle(q[0], q[1], 2.1, "w-city");
      pen.tip(map.view.circle(q[0], q[1], 5, "w-touch"), "The capital of " + it.nodes[i] + ", where the network puts it" + (tour && tour.length ? "; stop " + (tour.indexOf(i) + 1) + " of the tour" : ""));
    });
    return map;
  }

  /* The outline of what is axis k of the next figures. */
  function marked(pen, x, y, w, h, k) {
    var line = pen.rect(x, y, w, h, "w-none");
    line.style.cssText = "fill: none; stroke-width: 2.2; stroke: var(--fig-" + (k ? "ker" : "vsj") + ")";
  }

  /* An item as a parcel: its size shows its weight, its price is on it. */
  function parcel(pen, x, y, side, price, share, says) {
    var box = pen.rect(x, y, side, side, "w-parcel");
    if (says) pen.tip(box, says);
    if (share < 1) {
      tint(box, "var(--bg-primary)", 1).style.strokeDasharray = "2 2";
      tint(pen.rect(x, y, side * share, side, "w-parcel"), "var(--fig-c1)", 0.2 + 0.07 * price);
    } else if (price != null) {
      tint(box, "var(--fig-c1)", 0.1 + 0.08 * price);
    }
    pen.line(x + side / 2, y, x + side / 2, y + side * 0.2, "w-tape");
    if (price != null && side > 12) pen.text(x + side / 2, y + side / 2 + 4, price.toFixed(1), "w-tiny", "middle");
  }

  /* Items on shelves: `columns` to a row, in a box of width w. */
  function shelves(pen, x, y, w, columns, row, items) {
    var cell = w / columns;
    items.forEach(function (item, i) {
      var cx = x + (i % columns) * cell + cell / 2, foot = y + (Math.floor(i / columns) + 1) * row;
      parcel(pen, cx - item.side / 2, foot - item.side - 1, item.side, item.price, item.share == null ? 1 : item.share, item.says);
      if (item.axis >= 0) marked(pen, cx - item.side / 2, foot - item.side - 1, item.side, item.side, item.axis);
    });
    for (var r = 1; r <= Math.ceil(items.length / columns); r++) pen.line(x, y + r * row, x + w, y + r * row, "w-axis");
  }

  /* A knapsack with its opening at (x, y), w wide and h deep. */
  function sack(pen, x, y, w, h) {
    pen.path("M" + (x + w * 0.36) + " " + (y - 4) + "c0 -26 " + w * 0.28 + " -26 " + w * 0.28 + " 0", "w-strap");
    pen.path("M" + x + " " + y + "h" + w + "v" + (h - 18) + "q0 18 -18 18h" + (36 - w) + "q-18 0 -18 -18z", "w-sack");
    pen.rect(x - 5, y - 5, w + 10, 9, "w-flap");
  }

  /* A gauge: how much of a limit is used. */
  function gauge(pen, x, y, w, share, said) {
    pen.rect(x, y, w, 6, "w-frame");
    tint(pen.rect(x, y, w * Math.min(1, share), 6, "w-none"), "var(--fig-ker)", 0.75);
    pen.line(x + w, y - 3, x + w, y + 9, "w-ker");
    if (said) pen.text(x, y - 6, said, "w-note");
  }

  /* Assets as the tiles of a market map: green for a gain, red for a loss,
     stronger for a larger one, with the return in percent. */
  function market(pen, x, y, w, h, columns, returns, digits, pair) {
    var rows = Math.ceil(returns.length / columns), top = Math.max.apply(null, returns.map(Math.abs));
    returns.forEach(function (value, i) {
      var tw = w / columns, th = h / rows, tx = x + (i % columns) * tw, ty = y + Math.floor(i / columns) * th;
      tint(pen.tip(pen.rect(tx + 0.6, ty + 0.6, tw - 1.2, th - 1.2, "w-none"), "asset " + (i + 1) + ", predicted return " + value.toFixed(digits) + "%"), value >= 0 ? "#007F4E" : "#A54358", 0.15 + (0.7 * Math.abs(value)) / top);
      pen.text(tx + tw / 2, ty + th / 2 + 3, (value < 0 ? "\u2212" : "") + Math.abs(value).toFixed(digits), "w-tiny", "middle");
      if (pair.indexOf(i) >= 0) marked(pen, tx, ty, tw, th, pair.indexOf(i));
    });
  }

  /* The budget as a pie: one slice per asset held, the largest first, with
     the asset's number and share on the slices that have room. */
  function pie(pen, cx, cy, r, parts) {
    var from = -Math.PI / 2, total = parts.reduce(function (sum, p) { return sum + p; }, 0);
    parts.map(function (p, i) { return [p / total, i]; }).filter(function (p) { return p[0] > 1e-3; })
      .sort(function (a, b) { return b[0] - a[0]; }).forEach(function (p, k) {
        var to = from + 2 * Math.PI * p[0], mid = (from + to) / 2;
        var slice = pen.path("M" + cx + " " + cy + "L" + (cx + r * Math.cos(from)) + " " + (cy + r * Math.sin(from)) +
          "A" + r + " " + r + " 0 " + (p[0] > 0.5 ? 1 : 0) + " 1 " + (cx + r * Math.cos(to)) + " " + (cy + r * Math.sin(to)) + "Z", "w-slice");
        tint(pen.tip(slice, "asset " + (p[1] + 1) + ": " + (100 * p[0]).toFixed(1) + "% of the budget"), "var(--fig-c" + (k % 6) + ")", 0.9);
        if (p[0] > 0.084) {
          var tx = cx + 0.66 * r * Math.cos(mid), ty = cy + 0.66 * r * Math.sin(mid);
          pen.text(tx, ty, "asset " + (p[1] + 1), "w-tiny", "middle");
          pen.text(tx, ty + 10, Math.round(100 * p[0]) + "%", "w-tiny w-strong", "middle");
        }
        from = to;
      });
  }

  /* Price histories: one line per asset, the two axes in colour. */
  function prices(pen, x, y, w, h, past, marked) {
    var all = [].concat.apply([], past), low = Math.min.apply(null, all), top = Math.max.apply(null, all);
    function line(row) {
      return row.map(function (v, i) {
        return (i ? "L" : "M") + (x + (w * i) / (row.length - 1)).toFixed(1) + " " + (y + (h * (top - v)) / (top - low)).toFixed(1);
      }).join("");
    }
    past.forEach(function (row, i) { pen.tip(pen.path(line(row), "w-price"), "asset " + (i + 1) + ": " + row[row.length - 1].toFixed(1) + "% over the 63 days"); });
    var last = -Infinity;
    marked.slice().sort(function (i, j) { return past[j][past[j].length - 1] - past[i][past[i].length - 1]; }).forEach(function (i, k) {
      var path = pen.path(line(past[i]), "w-price"), end = past[i][past[i].length - 1];
      last = Math.max(last + 10, y + (h * (top - end)) / (top - low) + 3);
      path.style.stroke = marked.indexOf(i) ? "var(--fig-ker)" : "var(--fig-vsj)";
      path.style.strokeWidth = 2;
      path.style.strokeOpacity = 1;
      pen.text(x + w + 4, last, String(i + 1), "w-tiny");
    });
    pen.line(x, y, x, y + h, "w-axis");
    pen.line(x, y + h, x + w, y + h, "w-axis");
    pen.text(x, y + h + 14, "63 days ago", "w-note");
    pen.text(x + w, y + h + 14, "today", "w-note", "end");
    pen.text(x + 4, y - 6, "price, change in %", "w-note");
  }

  // ---- the first figure: each benchmark at its size, centred on y = MID

  var MID = 168;

  function sprite(pen, file, sheet, cut, x, y, w, h, title) {
    var NS = "http://www.w3.org/2000/svg", frame = document.createElementNS(NS, "svg"), image = document.createElementNS(NS, "image");
    [["x", x], ["y", y], ["width", w], ["height", h], ["viewBox", cut.join(" ")], ["preserveAspectRatio", "none"]].forEach(function (a) { frame.setAttribute(a[0], a[1]); });
    [["href", file], ["width", sheet[0]], ["height", sheet[1]]].forEach(function (a) { image.setAttribute(a[0], a[1]); });
    if (title) frame.appendChild(document.createElementNS(NS, "title")).textContent = title;
    frame.appendChild(image);
    pen.svg.appendChild(frame);
  }
  var sheets = 0;
  function cell(v) { return [v % GRID, Math.floor(v / GRID)]; }

  /* The grid of digits with its cells `side` wide. */
  function digits(pen, it, x, y, side) {
    var NS = "http://www.w3.org/2000/svg", name = "vsj-digit-" + ++sheets + "-", used = {}, group = document.createElementNS(NS, "g");
    function add(tag, attrs, parent) {
      var e = document.createElementNS(NS, tag);
      Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
      parent.appendChild(e);
      return e;
    }
    it.digits.forEach(function (d, v) {
      var id = name + d + "-" + it.copies[v];
      if (!used[id]) {
        used[id] = true;
        add("image", { href: DIGITS, width: 22 * COPIES, height: 220 }, add("symbol", { id: id, viewBox: [22 * it.copies[v], 22 * d, 22, 22].join(" ") }, group));
      }
      add("use", { href: "#" + id, x: x + side * cell(v)[0], y: y + side * cell(v)[1], width: side, height: side }, group);
    });
    pen.svg.appendChild(group);
    return group;
  }
  function cellAt(x, y, side) {
    return function (px, py) {
      var c = Math.floor((px - x) / side), r = Math.floor((py - y) / side);
      return c < 0 || r < 0 || c >= GRID || r >= GRID ? -1 : r * GRID + c;
    };
  }

  /* Each picture draws its part in a box at x: the input, the prediction and
     the decision, and returns the note under it. */
  var DRAW = {
    tsp: {
      input: function (pen, x, it) {
        // one flag per row, as the network reads them, and one position per row
        var row = 6.9, top = MID - 20 * row;
        it.flags.forEach(function (c, k) {
          var y = top + k * row, from = y + row / 2, to = MID - 30 + (60 * (k + 0.5)) / 40;
          sprite(pen, FLAGS, [400, 200], [40 * (c % 10), 20 * Math.floor(c / 10), 40, 20], x + 16, y + 0.2, 13, 6.5);
          pen.tip(pen.rect(x + 16, y, 13, row, "w-touch"), "Row " + (k + 1) + ": the flag of " + it.nodes[k] + ", 3 \u00d7 20 \u00d7 40 pixels");
          pen.line(x + 34, from, x + 74, to, "w-pairs w-thread");
          pen.line(x + 180, to, x + 212, from, "w-pairs w-thread");
          it.at[k].forEach(function (v, j) {
            tint(pen.tip(pen.rect(x + 214 + j * 11, y + 0.4, 10.4, row - 0.8, "w-none"), it.nodes[k] + ": coordinate " + "xyz"[j] + " of the capital on the globe, " + v.toFixed(2)), v > 0 ? "var(--fig-c0)" : "var(--fig-c1)", 0.15 + 0.85 * Math.min(1, Math.abs(v)));
          });
        });
        pen.text(x + 12, top + 7, "1", "w-tiny", "end");
        pen.text(x + 12, top + 40 * row - 1, "40", "w-tiny", "end");
        pen.tip(pen.rect(x + 76, MID - 36, 102, 72, "w-net"), "Two convolutions, pooling and two linear layers, \\(800 \\to 500 \\to 3\\). It reads every flag alone and gives the position of its capital.");
        pen.text(x + 127, MID - 8, "Network \\(f_\\theta\\)", "w-text w-strong", "middle");
        pen.text(x + 127, MID + 14, "ConvNet", "w-text", "middle");
        pen.text(x + 127, MID + 54, "each flag on its own", "w-note", "middle");
        pen.text(x + 250, 328, "\\(40 \\times 3\\) positions", "w-note", "end");
        pen.arrow(x + 252, MID, x + 270, MID, "w-ink");
        return "\\(40 \\times 3 \\times 20 \\times 40\\)";
      },
      z: function (pen, x, it, pair) {
        var w = 602 - 284, map = atlas(pen, 284, MID - 92, w, it, null);
        // the two distances that the axes of the next figures are
        pair.forEach(function (i, k) {
          var e = it.edges[i], a = map.px.apply(null, place(it.at[e[0]])), b = map.px.apply(null, place(it.at[e[1]])), tone = k ? "var(--fig-ker)" : "var(--fig-vsj)";
          var line = route(map, it.at[e[0]], it.at[e[1]], "w-tour"), y = MID + 106 + 19 * k;
          line.style.stroke = tone;
          line.style.strokeWidth = 2.4;
          [a, b].forEach(function (q) { map.view.circle(q[0], q[1], 3.4, "w-city").style.fill = tone; });
          pen.line(288, y, 306, y, "w-tour").style.stroke = tone;
          pen.text(312, y + 4, "\\(" + coordinate(it, "z", i) + " = " + it.z[i].toFixed(2) + "\\)", "w-note w-dark");
        });
        return "780 distances between 40 capitals, \\(z \\in \\mathbb{R}^{1600}\\)";
      },
      decision: function (pen, x, it) {
        var key = it.key;
        if (it.free) {
          // legs that are taken in part, the fainter the less
          var s = it.solve(it.z), map = atlas(pen, x, MID - 62, 214, it, []);
          it.edges.forEach(function (e, i) {
            if (s[i] < 5e-3) return;
            route(map, it.at[e[0]], it.at[e[1]], "w-tour").style.strokeOpacity = 0.2 + 0.8 * s[i];
            pen.tip(route(map, it.at[e[0]], it.at[e[1]], "w-touch"), it.name(i) + "\n\\(s = " + round(s[i], 3) + "\\), \\(z = " + it.z[i].toFixed(3) + "\\)");
          });
          return "The least total of the predicted distances under your own rows.";
        }
        if (!it.tour || it.tour.key !== key) it.tour = { key: key, order: it.order(it.z) };
        atlas(pen, x, MID - 62, 214, it, it.tour.order);
        return "The tour visits each capital once, at the least total of the predicted distances.";
      },
    },
    fknap: {
      input: function (pen, x, it) {
        var u = source(7), j;
        shelves(pen, x, MID - 116, 190, 8, 33, it.W[0].map(function (w, i) { return { side: 4 + 2.2 * Math.min(8, w), says: "item " + (i + 1) + ", weight " + w }; }));
        pen.text(x, MID + 110, "features of item 1", "w-note");
        for (j = 0; j < 8; j++) tint(pen.rect(x + 106 + j * 10.5, MID + 101, 9, 9, "w-none"), "var(--fig-c0)", 0.15 + 0.85 * u());
        return "48 items, \\(48 \\times 8\\) features";
      },
      z: function (pen, x, it, pair) {
        shelves(pen, x, MID - 112, 230, 8, 36, it.z.map(function (z, i) { return { side: 8 + 2.3 * Math.min(8, it.W[0][i]), price: z, axis: pair.indexOf(i), says: priced(it, i) }; }));
        return "one value per item, \\(z \\in \\mathbb{R}^{48}\\)";
      },
      decision: function (pen, x, it) {
        var s = it.solve(it.z), inside = [];
        s.forEach(function (share, i) { if (share > 0) inside.push({ side: 12 + 2.3 * Math.min(8, it.W[0][i]), price: it.z[i], share: share, says: priced(it, i) + "\n\\(s = " + round(share, 2) + "\\)" }); });
        inside.sort(function (a, b) { return b.share - a.share; });
        sack(pen, x + 8, MID - 88, 198, 176);
        shelves(pen, x + 12, MID - 84, 190, 6, 38, inside);
        var load = along(it.table[0].row, s);
        gauge(pen, x + 8, MID + 112, 198, load / it.b[0], "weight in the bag: " + round(load, 1) + " of " + it.b[0]);
        var parts = s.filter(function (v) { return v > 0 && v < 1; }).length;
        return inside.length - parts + " items whole" + (parts ? ", one in part (dashed)" : "");
      },
    },
    bknap: {
      input: function (pen, x, it) { return numbers(pen, x, 11 + it.seed); },
      z: function (pen, x, it, pair) {
        shelves(pen, x, MID - 122, 230, 10, 24, it.z.map(function (z, i) { return { side: 20, price: z, axis: pair.indexOf(i), says: priced(it, i) }; }));
        return "one profit per item, \\(z \\in \\mathbb{R}^{100}\\)";
      },
      decision: function (pen, x, it) {
        var s = packed(it), rows = Math.ceil(sum(s) / 9);
        sack(pen, x + 8, MID - 104, 198, 22 * rows + 24);
        shelves(pen, x + 10, MID - 102, 194, 9, 22, it.z.map(function (z, i) { return { side: 18.5, price: z, on: s[i], says: priced(it, i) }; }).filter(function (item) { return item.on; }));
        pen.text(x + 8, MID + 73, "its five capacities, used", "w-note");
        it.W.forEach(function (row, k) { gauge(pen, x + 8, MID + 80 + k * 11, 198, dot(row, s) / it.b[k]); });
        return sum(s) + " of 100 items, whole";
      },
    },
    sport: {
      input: function (pen, x, it) { return numbers(pen, x, 5 + it.seed); },
      z: function (pen, x, it, pair) {
        market(pen, x, MID - 102, 230, 204, 8, it.z.map(function (v) { return 100 * v; }), 1, pair);
        return "one return per asset in %, \\(z \\in \\mathbb{R}^{50}\\)";
      },
      decision: function (pen, x, it) {
        var s = it.solve(it.z);
        pie(pen, x + 107, MID - 18, 98, s);
        gauge(pen, x + 8, MID + 112, 198, risk(it.S, s) / it.gamma, "risk taken, up to the cap \\(\\gamma\\)");
        return "the budget, on " + held(s) + " of 50 assets";
      },
    },
    tport: {
      input: function (pen, x, it, pair) {
        var sums = it.z.map(function (_, i) {
          var at = 0, out = [0];
          it.past.forEach(function (day, d) {
            at += day[i];
            if (d % 3 === 2) out.push(at);
          });
          return out;
        });
        prices(pen, x, MID - 86, 172, 172, sums, pair);
        return "89 assets, \\(89 \\times 63\\) daily returns";
      },
      z: function (pen, x, it, pair) {
        market(pen, x, MID - 112, 230, 224, 9, it.z, 2, pair);
        return "mean forecast per asset in %, \\(z \\in \\mathbb{R}^{89}\\)";
      },
      decision: function (pen, x, it) {
        var s = it.solve(it.z);
        pie(pen, x + 107, MID, 102, s);
        return "the budget, on " + held(s) + " of 89 assets";
      },
    },
    match: {
      input: function (pen, x, it) {
        var side = 190 / GRID, at = cellAt(x, MID - 95, side);
        pen.tip(digits(pen, it, x, MID - 95, side), function (px, py) {
          var v = at(px, py);
          return v < 0 ? "" : "cell " + it.nodes[v] + ": the digit " + it.digits[v] + ", read as " + it.costs[v].toFixed(1);
        });
        return "\\(24 \\times 24\\) cells of MNIST digits";
      },
      z: function (pen, x, it, pair) {
        // the grid's 1104 edges, light where a pair is cheap and dark where it is dear
        var gap = 230 / (GRID - 1);
        function at(v) { return [x + gap * cell(v)[0], MID - 122 + gap * cell(v)[1]]; }
        it.edges.forEach(function (e, i) {
          var p = at(e[0]), q = at(e[1]), line = pen.line(p[0], p[1], q[0], q[1], "w-cost");
          line.style.strokeOpacity = 0.12 + 0.88 * Math.max(0, Math.min(1, it.z[i] / 99));
          pen.tip(line, "cells " + it.name(i) + "\ndigits " + it.digits[e[0]] + " and " + it.digits[e[1]] + ", \\(z = " + it.z[i].toFixed(1) + "\\), true cost " + it.truth[i]);
        });
        pair.forEach(function (i, k) {
          var e = it.edges[i], p = at(e[0]), q = at(e[1]), y = MID + 122 + 16 * k, tone = k ? "var(--fig-ker)" : "var(--fig-vsj)";
          pen.line(p[0], p[1], q[0], q[1], "w-cost").style.cssText = "stroke: " + tone + "; stroke-width: 5";
          pen.line(x, y, x + 18, y, "w-tour").style.stroke = tone;
          pen.text(x + 24, y + 4, "\\(" + coordinate(it, "z", i) + " = " + it.z[i].toFixed(1) + "\\)", "w-note w-dark");
        });
        return "1104 edges, the dear ones dark, \\(z \\in \\mathbb{R}^{1104}\\)";
      },
      decision: function (pen, x, it) {
        var s = it.solve(it.z), side = 198 / GRID, top = MID - 99, at = cellAt(x, top, side);
        digits(pen, it, x, top, side).style.opacity = 0.75;
        var partner = {};
        function pairs(taken) { return pen.path(it.edges.map(function (e, i) {
          if (!taken(s[i])) return "";
          var p = cell(e[0]), q = cell(e[1]);
          partner[e[0]] = partner[e[1]] = i;
          return "M" + (x + side * p[0] + 0.8) + " " + (top + side * p[1] + 0.8) + "h" + (side * (q[0] - p[0] + 1) - 1.6) + "v" + (side * (q[1] - p[1] + 1) - 1.6) + "h" + -(side * (q[0] - p[0] + 1) - 1.6) + "z";
        }).join(""), "w-domino"); }
        pairs(function (v) { return v > 0.5; }).style.strokeWidth = 0.9;
        // pairs that are taken in part
        if (it.free) pairs(function (v) { return v > 5e-3 && v <= 0.5; }).style.cssText = "stroke-width: 0.9; opacity: 0.45";
        pen.tip(pen.rect(x, top, 198, 198, "w-touch"), function (px, py) {
          var v = at(px, py), i = partner[v];
          return i === undefined ? "" : "cells " + it.name(i) + " are a pair: digits " + it.digits[it.edges[i][0]] + " and " + it.digits[it.edges[i][1]] + ", \\(z = " + it.z[i].toFixed(1) + "\\)";
        });
        return "288 pairs of cells, each cell in one";
      },
    },
  };

  function priced(it, i) {
    return it.name(i) + ", predicted value " + round(it.z[i], 2) + ", true value " + it.truth[i] + "\nit uses " + it.W.map(function (row) { return row[i]; }).join(", ") + (it.W.length > 1 ? " of the five capacities" : " of the weight");
  }
  /* The whole items that fit best, for the z of the instance. */
  function packed(it) {
    if (!it.whole || it.whole.key !== it.key) {
      var grain = it.z.every(function (v) { return Math.abs(10 * v - Math.round(10 * v)) < 1e-9; }) ? 0.1 : 1e-4;
      it.whole = { key: it.key, s: whole(it.z, it.W, it.b, grain).s };
    }
    return it.whole.s;
  }
  function held(s) { return s.filter(function (x) { return x > 1e-3; }).length; }

  /* Five features of an instance, as numbers. */
  function numbers(pen, x, seed) {
    var u = source(seed), i;
    for (i = 0; i < 5; i++) {
      pen.tip(pen.rect(x + 50, MID - 73 + i * 30, 90, 25, "w-box"), "Feature " + (i + 1) + " of this instance; the true values follow from all five.");
      pen.text(x + 95, MID - 55 + i * 30, (4 * u() - 2).toFixed(2).replace("-", "\u2212"), "w-number", "middle");
      pen.text(x + 42, MID - 55 + i * 30, "x_" + (i + 1), "w-math", "end");
    }
    return "5 features describe the instance";
  }

  function any(list) { return list[Math.floor(list.length * Math.random())]; }

  /* A new input: another instance, with its own prediction. */
  function renew(state) {
    var seed = Object.assign({}, state.seed), out = put(state, "edit");
    seed[state.problem] += 1 + Math.floor(5 * Math.random());
    out.seed = seed;
    // other countries have other distances, and another grid other digits
    return Object.assign(out, BENCH[state.problem].fixed ? put(state, "axes") : {});
  }
  /* The same input with the network's errors drawn anew. */
  function again(state) {
    var noise = Object.assign({}, state.noise), out = put(state, "edit");
    noise[state.problem] += 1;
    out.noise = noise;
    return Object.assign(out, BENCH[state.problem].fixed ? put(state, "axes") : {});
  }

  Widget.register("vsj.problem", {
    size: [1040, 342],
    label: "One benchmark of the paper: its input, the network, the predicted costs or values, the solver's program and the decision",
    state: START,
    shares: SHARED,
    choices: [{
      key: "problem", label: "benchmark", main: true,
      options: Object.keys(BENCH).map(function (name) { return { label: BENCH[name].label, value: name, tip: BENCH[name].about }; }),
      die: function (state) { return { problem: any(Object.keys(BENCH).filter(function (name) { return name !== state.problem; })) }; },
    }],
    acts: { input: renew, prediction: again },
    parts: function (state) {
      var wide = state.problem === "tsp";
      return [
        { label: "input and network", at: [0, 0, wide ? 277 : 364, 334] },
        { label: "prediction", at: wide ? [277, 0, 332, 334] : [364, 0, 246, 334] },
        { label: "program", at: [624, 24, 178, 290] },
        { label: "decision", at: [819, 0, 221, 334] },
      ];
    },
    panel: axisPanel,
    folds: [{ label: "tweak predictions", tip: "Set any coordinate of z by hand.", panel: predictions }],

    draw: function (pen, state) {
      var b = BENCH[state.problem], picture = DRAW[state.problem], it = instance(state), pair = axes(state), wide = state.problem === "tsp";
      function link(x0, x1, within) { if (within || !pen.part) pen.arrow(x0, MID, x1, MID, "w-ink"); }
      function title(x, said, act, hint) { pen.die(x + pen.text(x, 18, said, "w-title").getComputedTextLength() + 9, 4, act, hint); }
      title(8, "a) " + b.xtitle, "input", "Draw another input");
      pen.text(8, 328, picture.input(pen, 8, it, pair), "w-note");
      if (!wide) {
        link(204, 224, true);
        // a box: the network that predicts z
        pen.rect(228, MID - 36, 112, 72, "w-net");
        pen.text(284, MID - 8, "Network \\(f_\\theta\\)", "w-text w-strong", "middle");
        pen.text(284, MID + 14, b.predictor, "w-text", "middle");
        b.gives.forEach(function (line, i) { pen.text(284, MID + 56 + i * 18, line, "w-note", "middle"); });
        link(344, 364);
      }
      var x = wide ? 284 : 372;
      title(x, "b) " + b.ztitle, "prediction", "Draw the network's errors anew for the same input");
      pen.text(x, 328, picture.z(pen, x, it, pair), "w-note");
      link(608, 628);
      // a box: the solver, with the program it solves
      var own = it.free, rows = own ? [["\\(F s = b\\)", "your own numbers"], ["\\(0 \\le s \\le 1\\)", "the bounds of each edge"]] : b.program.slice(1), tall = 84 + 39 * rows.length, top = MID - tall / 2;
      pen.rect(632, top, 162, tall, "w-solver");
      pen.text(644, top + 22, (own ? "LP" : b.solver) + " solver", "w-text w-strong");
      pen.tip(pen.text(644, top + 46, b.program[0], "w-text"), b.tips[0]);
      pen.text(644, top + 66, "its rows \\(F\\), with bounds \\(b\\):", "w-note");
      rows.forEach(function (row, i) {
        pen.tip(pen.text(644, top + 89 + i * 39, row[0], "w-text"), own ? b.own : b.tips[i + 1]);
        pen.text(644, top + 105 + i * 39, row[1], "w-note");
      });
      link(798, 818);
      pen.text(822, 18, "c) " + b.stitle, "w-title");
      var more = picture.decision(pen, 822, it, pair);
      (own ? ["the cheapest \\(s^\\star(z)\\)", "under your \\(F\\) and \\(b\\)"] : b.best).forEach(function (line, i) { pen.tip(pen.text(822, 312 + 16 * i, line, "w-note"), more); });
    },
  });

  // ---- drawing a space: a box with two axes that carry numbers

  /* The scales of a box [x, y, w, h] over `range` = [x0, x1, y0, y1]; equal
     scales on both axes widen it when `square`. */
  function scales(at, range, square) {
    var x = at[0], y = at[1], w = at[2], h = at[3], sx = w / (range[1] - range[0]), sy = h / (range[3] - range[2]);
    if (square) sx = sy = Math.min(sx, sy);
    var cx = (range[0] + range[1]) / 2, cy = (range[2] + range[3]) / 2;
    return {
      scale: [sx, sy],
      px: function (p) { return [x + w / 2 + (p[0] - cx) * sx, y + h / 2 - (p[1] - cy) * sy]; },
      back: function (q) { return [cx + (q[0] - x - w / 2) / sx, cy - (q[1] - y - h / 2) / sy]; },
    };
  }
  function box(pen, at, title, names, range, square, ticks, hold) {
    var x = at[0], y = at[1], w = at[2], h = at[3], space = scales(at, range, square), px = space.px, back = space.back;
    pen.text(x, y - 12, title, "w-title");
    beside(pen, at, names[1]);
    pen.text(x + w, y + h + 27, names[0], "w-note", "end");
    var lo = back([x, y + h]), hi = back([x + w, y]), o = px([0, 0]);
    [0, 1].forEach(function (k) {
      steps(lo[k], hi[k], ticks && ticks[k]).forEach(function (v) {
        var q = px(k ? [lo[0], v] : [v, lo[1]]);
        if (k) {
          pen.line(x - 3, q[1], x, q[1], "w-axis");
          pen.text(x - 5, q[1] + 3, label(v), "w-tiny", "end");
        } else {
          pen.line(q[0], y + h, q[0], y + h + 3, "w-axis");
          pen.text(q[0], y + h + 12, label(v), "w-tiny", "middle");
        }
      });
    });
    space.at = at;
    var ground = pen.rect(x, y, w, h, "w-touch w-map");
    if (hold) ground.setAttribute("data-pan", hold);
    space.view = pen.window(x, y, w, h);
    space.view.svg.style.cursor = "grab";
    space.axes = function () {
      if (o[0] > x && o[0] < x + w) space.view.line(o[0], y, o[0], y + h, "w-axis");
      if (o[1] > y && o[1] < y + h) space.view.line(x, o[1], x + w, o[1], "w-axis");
    };
    pen.rect(x, y, w, h, "w-frame");
    return space;
  }
  // the name of the upright axis, along it
  function beside(pen, at, name, far) { pen.text(at[0] - (far || 34), at[1] + at[3] / 2, name, "w-note w-upright" + (name.length > 42 ? " w-long" : ""), "middle", true); }
  function label(v) { return String(Number(v.toPrecision(10))).replace("-", "\u2212"); }
  function steps(lo, hi, given) {
    if (given) return given.filter(function (v) { return v >= lo && v <= hi; });
    var raw = (hi - lo) / 4, ten = Math.pow(10, Math.floor(Math.log10(raw))), step = [1, 2, 5, 10].map(function (m) { return m * ten; }).find(function (s) { return s >= raw; }), out = [];
    for (var v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(Number((Math.round(v / step) * step).toPrecision(10)));
    return out;
  }

  /* A curved arrow from p to q, bent by `bend` pixels (up when negative),
     with a text where it passes x = `gap`. */
  function arc(pen, p, q, said, cls, bend, gap, says) {
    if (pen.part) return;
    var c1 = [p[0] + (q[0] - p[0]) * 0.3, p[1] + (q[1] - p[1]) * 0.3 + bend];
    var c2 = [p[0] + (q[0] - p[0]) * 0.7, p[1] + (q[1] - p[1]) * 0.7 + bend], d = unit([q[0] - c2[0], q[1] - c2[1]]);
    var tip = [q[0] - 9 * d[0], q[1] - 9 * d[1]], way = "M" + p.join(" ") + "C" + c1.join(" ") + " " + c2.join(" ") + " " + tip.join(" ");
    pen.path(way, cls + " w-arc");
    pen.polygon([q, [tip[0] - 3.8 * d[1], tip[1] + 3.8 * d[0]], [tip[0] + 3.8 * d[1], tip[1] - 3.8 * d[0]]], cls + " w-head");
    if (says) pen.tip(pen.path(way, "w-touch"), says);
    if (!said) return;
    var m = p, t, r;
    for (t = 0; t <= 1; t += 0.02) {
      r = 1 - t;
      var now = [0, 1].map(function (k) { return r * r * r * p[k] + 3 * r * r * t * c1[k] + 3 * r * t * t * c2[k] + t * t * t * q[k]; });
      if (Math.abs(now[0] - gap) < Math.abs(m[0] - gap)) m = now;
    }
    var paper = pen.rect(0, m[1] - 9, 0, 18, "w-paper"), text = pen.text(m[0], m[1] + 4, said, "w-text", "middle"), wide = text.getComputedTextLength() + 8;
    paper.setAttribute("x", m[0] - wide / 2);
    paper.setAttribute("width", wide);
    if (says) pen.tip(text, says);
  }

  function centre(poly) {
    // of area, for a label
    var area = 0, x = 0, y = 0;
    poly.forEach(function (p, i) {
      var q = poly[(i + 1) % poly.length], c = p[0] * q[1] - q[0] * p[1];
      area += c;
      x += (p[0] + q[0]) * c;
      y += (p[1] + q[1]) * c;
    });
    return { at: [x / (3 * area), y / (3 * area)], area: Math.abs(area) / 2 };
  }

  /* Colours in three numbers. A solution has the colour that its two
     coordinates mix from the four corners of the unit square. */
  // Any CSS colour (a hex, var(), color-mix, oklch) as [r, g, b]: the
  // browser resolves it on a probe element.
  function rgb(hex) {
    if (hex.charAt(0) !== "#") {
      var probe = document.createElement("span");
      probe.style.color = hex;
      document.body.appendChild(probe);
      var c = getComputedStyle(probe).color;
      probe.remove();
      var cv = document.createElement("canvas").getContext("2d");
      cv.fillStyle = c;
      cv.fillRect(0, 0, 1, 1);
      return Array.prototype.slice.call(cv.getImageData(0, 0, 1, 1).data, 0, 3);
    }
    hex = hex.replace("#", "");
    if (hex.length === 3) hex = hex.replace(/./g, "$&$&");
    return [0, 2, 4].map(function (i) { return parseInt(hex.slice(i, i + 2), 16); });
  }
  function mix(a, b, t) { return a.map(function (v, i) { return v + (b[i] - v) * t; }); }
  function ink(c) { return "rgb(" + c.map(Math.round).join(",") + ")"; }
  function palette(pen, most) {
    var paper = rgb(pen.value("--bg-primary")), tint = parseFloat(pen.value("--fig-tint")), corner = ["c0", "c1", "c2", "c3"].map(function (c) { return rgb(pen.value("--fig-" + c)); });
    function shares(s) {
      var a = Math.max(0, Math.min(1, s[0] / most)), b = Math.max(0, Math.min(1, s[1] / most));
      return [(1 - a) * (1 - b), a * (1 - b), (1 - a) * b, a * b];
    }
    function full(s) {
      var v = shares(s);
      return [0, 1, 2].map(function (k) { return v.reduce(function (sum, x, i) { return sum + x * corner[i][k]; }, 0); });
    }
    return {
      dark: paper[0] < 128, full: full,
      // between the corners the colour fades into the paper, where a mix of them would turn grey
      paper: function (s) { return mix(paper, full(s), tint * (0.5 + 0.5 * Math.max(0, (dot(shares(s), shares(s)) - 0.25) / 0.75))); },
    };
  }

  /* The address of an image of the box `at` with `fine` dots a unit, each in
     the colour of its place; where `shapes` are given, only inside those. */
  function painted(at, fine, colour, shapes) {
    var canvas = document.createElement("canvas"), brush = canvas.getContext("2d"), cols = canvas.width = Math.round(at[2] * fine), rows = canvas.height = Math.round(at[3] * fine);
    var data = brush.createImageData(cols, rows), pixels = data.data, k = 0;
    for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++, k += 4) {
      var c = colour([at[0] + (i + 0.5) / fine, at[1] + (j + 0.5) / fine]);
      pixels[k] = c[0];
      pixels[k + 1] = c[1];
      pixels[k + 2] = c[2];
      pixels[k + 3] = 255;
    }
    brush.putImageData(data, 0, 0);
    if (!shapes) return canvas.toDataURL();
    var cut = document.createElement("canvas"), knife = cut.getContext("2d");
    cut.width = cols;
    cut.height = rows;
    knife.setTransform(fine, 0, 0, fine, -at[0] * fine, -at[1] * fine);
    knife.lineWidth = 0.5;
    knife.lineJoin = "round";
    shapes.forEach(function (shape) {
      knife.beginPath();
      shape.forEach(function (p) { knife.lineTo(p[0], p[1]); });
      knife.closePath();
      knife.fill();
      knife.stroke();
    });
    knife.globalCompositeOperation = "source-in";
    knife.setTransform(1, 0, 0, 1, 0, 0);
    knife.drawImage(canvas, 0, 0);
    return cut.toDataURL();
  }
  function placed(view, at, address) {
    var image = document.createElementNS("http://www.w3.org/2000/svg", "image");
    [["href", address], ["x", at[0]], ["y", at[1]], ["width", at[2]], ["height", at[3]], ["preserveAspectRatio", "none"]].forEach(function (a) { image.setAttribute(a[0], a[1]); });
    return view.svg.appendChild(image);
  }

  /* The colours over the window, n x n, the first row at the lowest z_2. */
  function coloured(sheet, cut, colour, n) {
    var name = [colour.dark, n].join(), w = cut.window, solved = sheet.plates ? sheet.at : sheet.s, out = new Float32Array(3 * n * n);
    if (sheet.images[name]) return sheet.images[name];
    for (var j = 0; j < n; j++) for (var i = 0; i < n; i++) out.set(colour.paper(solved([w[0] + ((w[1] - w[0]) * (i + 0.5)) / n, w[2] + ((w[3] - w[2]) * (j + 0.5)) / n])), 3 * (j * n + i));
    return (sheet.images[name] = out);
  }

  /* The box of a bent prediction space: the sheet as a surface over its
     floor, which carries the two axes. It turns where it is dragged. */
  function raised(pen, at, title, names, cut, sheet, colour, turn) {
    var w = cut.window, wide = 0.75 * at[2], middle = [at[0] + 0.44 * at[2], at[1] + at[3] / 2 + 2], all = [at[0] - 34, at[1] - 22, at[2] + 64, at[3] + 50], scene = relief(sheet, w, turn, middle, wide), side = w[1] - w[0], n = 360;
    var space = { at: at, scale: [wide / side, wide / side], px: function (p) { return scene.on(p).slice(0, 2); }, raised: true };
    pen.text(at[0], at[1] - 12, title, "w-title");
    if (sheet.globe) {
      beside(pen, at, names[1], 40);
      pen.text(at[0] + at[2], at[1] + at[3] + 27, names[0], "w-note", "end");
    }
    var address = scene.draw(all, pen.part ? 3 : 2, coloured(sheet, cut, colour, n), n);
    sheet.scene = scene;
    space.back = scene.back;

    // a line given by points with their height, where the surface does not cover it
    function seen(points, cls) {
      var way = "", pen_down = false;
      points.forEach(function (q) {
        var hidden = scene.hides(q);
        if (!hidden) way += (pen_down ? "L" : "M") + q[0].toFixed(1) + " " + q[1].toFixed(1);
        pen_down = !hidden;
      });
      return way && pen.path(way, cls);
    }
    function between(p, q, h, k) {
      var out = [];
      for (var i = 0; i <= 40; i++) out.push(h === undefined ? scene.on(mix(p, q, i / 40)) : scene.see(mix(p, q, i / 40), h[0] + ((h[1] - h[0]) * i) / 40));
      return out;
    }
    var corner = [[w[0], w[2]], [w[1], w[2]], [w[1], w[3]], [w[0], w[3]]], ball = scene.on.sphere;
    if (ball) {
      // the whole globe: its outline, and a meridian and a parallel every 30 degrees
      var back = pen.window(all[0], at[1] - 4, all[2], at[3] + 12);
      function drawn(points, cls) {
        var way = "", on = false;
        points.forEach(function (q) {
          if (q[3] > -1e-3) way += (on ? "L" : "M") + q[0].toFixed(1) + " " + q[1].toFixed(1);
          on = q[3] > -1e-3;
        });
        if (way) back.path(way, cls);
      }
      function around(f) {
        var out = [];
        for (var i = 0; i <= 120; i++) out.push(ball(f((i * Math.PI) / 60)));
        return out;
      }
      for (var h = 0; h < 6; h++) {
        var x = Math.cos((h * Math.PI) / 6), y = Math.sin((h * Math.PI) / 6);
        drawn(around(function (t) { return [x * Math.cos(t), Math.sin(t), y * Math.cos(t)]; }), "w-globe");
        if (h) drawn(around(function (t) { var v = ((h - 3) * Math.PI) / 6; return [Math.cos(v) * Math.cos(t), Math.sin(v), Math.cos(v) * Math.sin(t)]; }), "w-globe");
      }
      back.path("M" + scene.on.limb().map(function (q) { return q[0].toFixed(1) + " " + q[1].toFixed(1); }).join("L") + "Z", "w-globe w-limb");
    } else {
      // the floor, with the numbers of each axis along the side nearer to the reader
      corner.forEach(function (p, i) { seen(between(p, corner[(i + 1) % 4], [0, 0]), "w-axis"); });
    }
    // from a towards b, or away from the middle where the globe ends at a
    function outward(a, b) {
      var d = [b[0] - a[0], b[1] - a[1]];
      if (Math.hypot(d[0], d[1]) < 1e-6) d = [a[0] - middle[0], a[1] - middle[1]];
      return Math.hypot(d[0], d[1]) < 1e-6 ? [0, 1] : unit(d);
    }
    [0, 1].forEach(function (k) {
      var last = null, marks = [], ends = [w[2 - 2 * k], w[3 - 2 * k]].map(function (other) { var p = [(w[0] + w[1]) / 2, (w[2] + w[3]) / 2]; p[1 - k] = other; return p; });
      var near = ball || scene.see(ends[0], 0)[1] > scene.see(ends[1], 0)[1] ? 0 : 1, out = near ? 1 : -1;
      function off(v, far) { var p = [v, v]; p[1 - k] = ends[near][1 - k] + out * far * side; return ball ? scene.on(p) : scene.see(p, 0); }
      steps(w[2 * k], w[2 * k + 1]).forEach(function (v) {
        var a = off(v, 0), b = off(v, 0.025), c = off(v, 0.085);
        if (ball) {
          // as far from the edge as on a flat drawing
          var u = outward(a, b);
          b = [a[0] + 4 * u[0], a[1] + 4 * u[1]];
          c = [a[0] + 14 * u[0], a[1] + 14 * u[1]];
        }
        if (last && Math.hypot(c[0] - last[0], (c[1] - last[1]) * 2) < 24) return;
        last = c;
        marks.push(c);
        pen.line(a[0], a[1], b[0], b[1], "w-axis");
        pen.text(c[0], c[1] + 3, label(v), "w-tiny", "middle");
      });
      // the name stands off the middle of the axis, or between two of its
      // numbers where it would cover one there, inside the drawing
      var half = 2.4 * names[k].replace(/\\[a-z]+|[_^{}()\\]/g, "").length + 8, m, spots = [0.5, 0.75, 0.25, 0.5];
      for (var t = 0; t < spots.length; t++) {
        m = off(w[2 * k] + spots[t] * (w[2 * k + 1] - w[2 * k]), 0.19);
        if (t === spots.length - 1) m = [m[0], m[1] + 12];
        if (m[0] - half >= all[0] && m[0] + half <= all[0] + all[2] && !marks.some(function (c) { return Math.abs(c[1] + 3 - m[1] - 8) < 11 && Math.abs(c[0] - m[0]) < half + 8; })) break;
      }
      if (ball) {
        var from = off((w[2 * k] + w[2 * k + 1]) / 2, 0), along = outward(from, m);
        m = [from[0] + 30 * along[0], from[1] + 30 * along[1]];
      }
      if (!ball) pen.text(m[0], m[1] + 8, names[k], "w-note", "middle");
    });
    var image = placed(pen, all, address);
    image.setAttribute("class", "w-turn");
    image.setAttribute("data-wheel", "turn");
    image.setAttribute("data-pan", "pan0");
    space.image = image;
    // its rim, and the corners' height over the floor
    corner.forEach(function (p, i) {
      seen(between(p, corner[(i + 1) % 4]), "w-rim");
      if (!ball) seen(between(p, p, [0, LOW + TALL * sheet.height(p)]), "w-post");
    });
    if (!ball && !sheet.flat) {
      // the height is named on the post that stands farthest to the right
      var post = corner.slice().sort(function (p, q) { return scene.see(q, 0)[0] - scene.see(p, 0)[0]; })[0], foot = scene.see(post, 0), head = scene.see(post, LOW + TALL * sheet.height(post));
      pen.text(foot[0] + 24, (foot[1] + head[1]) / 2 + 8, "how much s reacts", "w-tiny w-upright", "middle", true);
    }
    space.view = pen.window(all[0], all[1], all[2], all[3]);
    space.axes = function () {};
    // lines of z on the surface, the nearer the stronger
    space.lines = function (lines, cls, plain) {
      var LEVELS = 6, paths = filled(LEVELS, "");
      // a long piece is cut in short ones, each shown where the surface leaves
      // it in view: a line across a plate ends on the step to the next one
      var short = (w[1] - w[0]) / 48;
      lines.forEach(function (line) {
        var last = -1;
        for (var i = 1; i < line.length; i++) {
          var piece = within(line[i - 1], line[i], w);
          if (!piece) {
            last = -1;
            continue;
          }
          var cuts = Math.max(1, Math.ceil(Math.hypot(piece[1][0] - piece[0][0], piece[1][1] - piece[0][1]) / short));
          for (var c = 0; c < cuts; c++) {
            var a = scene.on(mix(piece[0], piece[1], c / cuts)), b = scene.on(mix(piece[0], piece[1], (c + 1) / cuts));
            if (scene.hides(a) || scene.hides(b)) {
              last = -1;
              continue;
            }
            var level = plain ? 0 : Math.max(0, Math.min(LEVELS - 1, Math.floor(((b[2] - 0.84) / 0.36) * LEVELS)));
            if (level !== last) paths[level] += "M" + a[0].toFixed(1) + " " + a[1].toFixed(1);
            paths[level] += "L" + b[0].toFixed(1) + " " + b[1].toFixed(1);
            last = level;
          }
        }
      });
      paths.forEach(function (way, i) {
        if (!way) return;
        var path = space.view.path(way, cls);
        if (plain) return;
        path.style.strokeWidth = 0.35 + 0.04 * i;
        path.style.strokeOpacity = 0.22 + 0.04 * i;
      });
    };
    return space;
  }

  /* The prediction space on the two axes: each z in the colour of its solution,
     and over it the grid of the metric, with cells of one size in it. Seen from
     above, on the axes z_1 and z_2, or when `solid` as a surface that stands up
     where steps of z are long, and is a plane where all count the same. */
  function prediction(pen, at, it, cut, sheet, names, z, turn, solid) {
    var w = cut.window, colour = palette(pen, cut.most), title = NAMES[0], space = !solid ? box(pen, at, title, names, w, true, null, "pan0") : raised(pen, at, title, names, cut, sheet, colour, turn), view = space.view;
    function told(x, y) {
      var p = space.back([x, y]), s = p && sheet.at(p);
      return p ? both(it, cut.pair, "z", p) + "\nthe solver returns " + both(it, cut.pair, "s", s) + (sheet.flat ? "\nFlat: a step of z counts the same everywhere, so the grid stays square." : sheet.globe ? "\nA piece of a globe. The thin lines are its meridians and parallels. The wheel button turns it." : "\nThe sheet is higher where a step of z is longer, and the cells of the grid are smaller there. The wheel button turns it.") + "\nThe colour is that of this solution in the decision space." : "The wheel button turns the sheet.";
    }
    if (solid) pen.tip(space.image, told);
    else if (sheet.plates) cut.cells.forEach(function (c) {
      // one solution per cell
      var piece = view.polygon(c.poly.map(space.px), "");
      piece.style.fill = piece.style.stroke = ink(colour.paper(c.v));
      pen.tip(piece, told);
    });
    else {
      var name = [colour.dark, "z"].join();
      sheet.images[name] = sheet.images[name] || painted(at, 1, function (q) { return colour.paper(sheet.s(space.back(q))); });
      pen.tip(placed(view, at, sheet.images[name]), told);
    }
    space.axes();
    if (!solid) view.path(grid(sheet, cut).map(function (line) { return "M" + line.map(function (p) { return space.px(p).map(function (x) { return x.toFixed(1); }).join(" "); }).join("L"); }).join(""), "w-geo");
    else space.lines(grid(sheet, cut), "w-geo");
    var t = space.px(cut.truth);
    view.circle(t[0], t[1], 4, "w-hollow");
    view.text(t[0] + 7, t[1] - 5, "true z", "w-note w-dark");
    pen.tip(view.circle(t[0], t[1], 9, "w-touch"), "The true values: " + both(it, cut.pair, "z", cut.truth));
    return space;
  }
  // a closed polygon as a line of short pieces
  function edged(poly) {
    var out = [];
    poly.forEach(function (p, i) { for (var k = 0; k < 24; k++) out.push(mix(p, poly[(i + 1) % poly.length], k / 24)); });
    return out.concat([poly[0]]);
  }

  /* The names of the cells, where nothing covers them. */
  function named(space, cut, sheet, taken) {
    if (!sheet.plates && !sheet.kinks) return;
    var w = cut.window;
    cut.cells.forEach(function (cell) {
      var poly = cell.poly;
      [[[-1, 0], -w[0]], [[1, 0], w[1]], [[0, -1], -w[2]], [[0, 1], w[3]]].forEach(function (side) { if (poly.length) poly = clip(poly, side[0], side[1]); });
      if (poly.length < 3) return;
      var c = centre(poly), at = space.px(c.at), wide = 3.4 * cell.name.length;
      // a name near the edge moves inside
      if (space.at) at[0] = Math.max(space.at[0] + wide, Math.min(space.at[0] + space.at[2] - wide, at[0]));
      if (c.area * space.scale[0] * space.scale[1] < 900 || taken.some(function (p) { return Math.hypot((p[0] - at[0]) / 2, p[1] - at[1]) < 17; })) return;
      space.view.text(at[0], at[1] + 4, cell.name, "w-note w-dark", "middle");
      taken = taken.concat([[at[0] - 24, at[1]], [at[0] + 24, at[1]]]);
    });
  }

  /* Where a row of the program meets its bound in the plane of the two axes,
     with the other coordinates as in s: the points at distance t from s along
     unit directions. A row is at most quadratic, so three values give it. */
  function reach(row, s, pair, d) {
    function v(t) {
      var now = s.slice();
      now[pair[0]] += t * d[0];
      now[pair[1]] += t * d[1];
      return row.value(now) - row.high;
    }
    var c = v(0), a = (v(1) + v(-1)) / 2 - c, b = (v(1) - v(-1)) / 2, root = b * b - 4 * a * c;
    if (Math.abs(a) < 1e-12 * (Math.abs(b) + 1e-300)) return Math.abs(b) > 1e-12 ? [-c / b] : [];
    return root < 0 ? [] : [(-b + Math.sqrt(root)) / (2 * a), (-b - Math.sqrt(root)) / (2 * a)];
  }

  /* The decision space on the two axes: the feasible set, the solutions in
     the colours of the prediction space, and the rows at their bounds. */
  function decision(pen, at, it, cut, sheet, names, s, rows, zoom, frame) {
    var m = cut.most, flat = !it.smooth, colour = palette(pen, m), w = cut.window, pair = cut.pair, here = [s[pair[0]], s[pair[1]]];
    var space = box(pen, at, NAMES[1], names, frame, true, flat && zoom === 1 && [[0, 1], [0, 1]], "pan1"), view = space.view;
    // the feasible set as the palette: a colour for each solution, which every z in the prediction space takes from here
    var set = cut.shadow.map(space.px), key = [colour.dark, m, frame].join();
    if (it.paint !== key) {
      it.paint = key;
      it.painting = painted(at, 1, function (q) { return colour.paper(space.back(q)); });
    }
    placed(view.cutout(set), at, it.painting);
    pen.tip(view.polygon(set, "w-face w-open"), function (x, y) {
      var p = space.back([x, y]);
      return both(it, pair, "s", p) + "\nThe feasible set: every pair that some allowed decision has. A z has the colour of its solution here.";
    });
    space.axes();
    // the two rows of the requirement space, as lines at their bounds
    rows.forEach(function (row, k) {
      if (row.equal || !isFinite(row.high)) return;
      var g = row.gradient(s), d = pair.map(function (a) { var at = g.at.indexOf(a); return at < 0 ? 0 : g.v[at]; }), size = Math.hypot(d[0], d[1]), points = [];
      if (size < 1e-12) return;
      d = scaled(d, 1 / size);
      if (row.unit) {
        // the risk: an ellipse, in the directions around its middle
        var S = it.S, rest = pair.map(function (a) { return dot(S[a], s) - S[a][pair[0]] * here[0] - S[a][pair[1]] * here[1]; }), A = [[S[pair[0]][pair[0]], S[pair[0]][pair[1]]], [S[pair[1]][pair[0]], S[pair[1]][pair[1]]]], det = A[0][0] * A[1][1] - A[0][1] * A[1][0];
        var mid = [(-A[1][1] * rest[0] + A[0][1] * rest[1]) / det, (A[1][0] * rest[0] - A[0][0] * rest[1]) / det], from = s.slice();
        from[pair[0]] = mid[0];
        from[pair[1]] = mid[1];
        for (var h = 0; h <= 90; h++) {
          var e = [Math.cos((h * Math.PI) / 45), Math.sin((h * Math.PI) / 45)], far = reach(row, from, pair, e).filter(function (t) { return t >= 0; })[0];
          if (far !== undefined) points.push([mid[0] + far * e[0], mid[1] + far * e[1]]);
        }
      } else {
        var t = reach(row, s, pair, d)[0], foot = [here[0] + t * d[0], here[1] + t * d[1]];
        points = [[foot[0] - 9 * m * d[1], foot[1] + 9 * m * d[0]], [foot[0] + 9 * m * d[1], foot[1] - 9 * m * d[0]]];
      }
      var way = "M" + points.map(function (p) { return space.px(p).join(" "); }).join("L");
      view.path(way, "w-ker w-thin");
      pen.tip(view.path(way, "w-touch"), "Row " + (k + 1) + ", " + row.label + ", at its bound, with the other coordinates as in \\(s^\\star\\).");
    });
    if (sheet.plates || flat) cut.cells.forEach(function (cell) {
      if (!cell.v) return;
      var q = space.px(cell.v), dotted = view.circle(q[0], q[1], 5.5, "w-vertex");
      dotted.style.fill = ink(colour.full(cell.v));
      if (!sheet.plates) dotted.style.opacity = 0.45;
      pen.tip(dotted, "The solution " + cell.name + " of every z in the cell of this colour" + (sheet.plates ? "" : ", without the regulariser") + "\nAt this z: \\(z^\\top s = " + round(dot(it.z, cell.s), 3) + "\\)");
      if (cut.cells.length < 6 && zoom <= 1) view.text(q[0] + (cell.v[0] > 0.5 ? 9 : -9), q[1] + (cell.v[1] > 0.5 ? -9 : 18), cell.name, "w-note", cell.v[0] > 0.5 ? "start" : "end");
    });
    space.here = space.px(here);
    space.spot = function (s) { return space.px([s[pair[0]], s[pair[1]]]); };
    return space;
  }

  /* A move of ker F on a graph: the two axes and two more edges that close a
     ring of four nodes, taken in turn out and in, so that no node's row
     changes. Of all such rings one that the solution can follow, and among
     those the one that changes the total least. Gives [edge, +1 or -1] four
     times, or null where no ring of four goes through both. */
  function ring(it, pair, s) {
    var e = it.edges[pair[0]], f = it.edges[pair[1]], at = {}, best = null, most = -1, least = Infinity, meets = e.filter(function (v) { return f.indexOf(v) >= 0; })[0];
    it.edges.forEach(function (g, i) { at[g[0] + "," + g[1]] = at[g[1] + "," + g[0]] = i; });
    var loops = it.parts.filter(function (r) { return r.part.length > 1 && met(r, s); });
    // the third edge goes on from the second, or joins it to the first
    function take(second, third, fourth) {
      if (third === undefined || fourth === undefined) return;
      [1, -1].forEach(function (way) {
        var all = [[pair[0], way], [pair[1], second * way], [third, (second < 0 ? 1 : -1) * way], [fourth, -way]];
        // nor may the edges inside a part that is at its bound
        if (loops.some(function (r) { return all.reduce(function (sum, m) { return sum + (r.row.at.indexOf(m[0]) < 0 ? 0 : m[1]); }, 0); })) return;
        var free = all.filter(function (m) { var v = s[m[0]] + m[1]; return v > -1e-6 && v < 1 + 1e-6; }).length, change = it.sense * all.reduce(function (sum, m) { return sum + m[1] * it.z[m[0]]; }, 0);
        if (free < most || (free === most && change >= least)) return;
        best = all;
        most = free;
        least = change;
      });
    }
    if (meets !== undefined) {
      var a = e[0] === meets ? e[1] : e[0], b = f[0] === meets ? f[1] : f[0];
      it.nodes.forEach(function (_, v) { if (v !== meets && v !== a && v !== b) take(-1, at[b + "," + v], at[v + "," + a]); });
    } else {
      take(1, at[e[1] + "," + f[0]], at[f[1] + "," + e[0]]);
      take(1, at[e[1] + "," + f[1]], at[f[0] + "," + e[0]]);
    }
    return best;
  }

  /* The third coordinate beside the two axes: on a graph the next edge of the
     ring, or one at the nodes of the rows in view; else the most undecided
     one, or the largest. */
  function third(it, pair, s, rows) {
    var left = s.map(function (_, i) { return i; }).filter(function (i) { return pair.indexOf(i) < 0; });
    function best(value) { return left.reduce(function (m, i) { return value(i) > value(m) ? i : m; }, left[0]); }
    if (it.edges) {
      var moves = ring(it, pair, s);
      return moves ? moves[2][0] : best(function (i) { return it.edges[i].filter(function (v) { return v === rows[0].node || v === rows[1].node; }).length + 0.5 * s[i]; });
    }
    var undecided = it.box && best(function (i) { return Math.min(s[i], 1 - s[i]); });
    return it.box && Math.min(s[undecided], 1 - s[undecided]) > 1e-6 ? undecided : best(function (i) { return s[i]; });
  }

  /* What of ker F shows on three coordinates: the directions along which no row
     that is at its bound changes. First those that move the three alone; where
     there are none, a ring of four edges; or the nearest to a move of the two
     axes, in which all coordinates take part. Says in words what moves. */
  function kernel(it, pair, on, s) {
    var held = it.table.filter(function (r) { return met(r, s); }), own = [], ker = [];
    function add(list, v, against) {
      against.forEach(function (u) { v = minus(v, scaled(u, dot(u, v))); });
      if (Math.hypot(v[0], v[1], v[2]) > 1e-6) list.push(unit(v));
    }
    held.forEach(function (r) {
      var g = r.gradient(s), v = on.map(function (i) { var k = g.at.indexOf(i); return k < 0 ? 0 : g.v[k]; });
      if (Math.hypot(v[0], v[1], v[2]) > 1e-12) add(own, unit(v), own);
    });
    [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach(function (e) { if (own.length + ker.length < 3) add(ker, e, own.concat(ker)); });
    if (ker.length) return { held: held.length, dirs: ker, says: "with the other coordinates as they are" };
    var moves = it.edges && !it.free && ring(it, pair, s);
    if (moves) {
      var name = function (way) { return moves.filter(function (m) { return m[1] === way; }).map(function (m) { return it.name(m[0]); }).join(" and "); };
      return { held: held.length, dirs: [on.map(function (i) { return moves.find(function (m) { return m[0] === i; })[1]; })], step: true, says: name(1) + " in, " + name(-1) + " out, in equal parts" };
    }
    var ask = zeros(s.length), one = filled(s.length, 1);
    pair.forEach(function (i) { ask[i] = s[i] > 0.5 ? -1 : 1; });
    var d = surrogate(one, one, held.map(function (r) { return [r.gradient(s), Infinity]; }), zeros(s.length)).move(ask), v = on.map(function (i) { return d[i]; });
    return Math.hypot(v[0], v[1], v[2]) > 1e-6 ? { held: held.length, dirs: [unit(v)], says: "with every other coordinate moving a little" } : { dirs: [], says: "" };
  }

  // the middle of the cube, or nearer to the solution when zoomed in
  function centred(here, m, zoom) { return here.map(function (v) { return zoom > 1 ? v / m + (0.5 - v / m) / zoom : 0.5; }); }
  /* The coordinate in which two directions of all coordinates come apart most
     when seen with the two axes. */
  function between(pair, u, v) {
    function on(d) { return [d[pair[0]], d[pair[1]]]; }
    var a = on(u), b = on(v), aa = dot(a, a), bb = dot(b, b), ab = dot(a, b), all = aa + bb + 2 * ab, most = -1, best = 0;
    u.forEach(function (x, i) {
      if (pair.indexOf(i) >= 0) return;
      var y = v[i], wide = (aa + x * x) * (bb + y * y) - (ab + x * y) * (ab + x * y), value = wide / Math.pow(all + (x + y) * (x + y), 2);
      if (value <= most) return;
      most = value;
      best = i;
    });
    return best;
  }
  function deepened(it, cut, s, rows, parts) {
    var on = cut.pair.concat(parts ? between(cut.pair, parts[0], parts[1]) : third(it, cut.pair, s, rows)), here = on.map(function (i) { return s[i]; });
    return { on: on, here: here, most: it.smooth ? Math.max(cut.most, 1.15 * here[2]) : 1 };
  }

  /* A convex body in the colours of the palette, which depend on the first two
     coordinates: the faces away from the reader, then the near ones, which let
     them show through. `to` points to the reader. */
  function solidBody(view, faces, px, to, colour, m) {
    var c = faces.length && middle(faces.reduce(function (all, f) { return all.concat(f); }, [])), edges = {};
    var back = view.window.apply(view, view.bounds), front = view.window.apply(view, view.bounds), SIDE = 100;
    back.svg.style.opacity = 0.95;
    front.svg.style.opacity = 0.5;
    if (faces.length) colour.floor = painted([0, 0, SIDE, SIDE], 1, function (q) { return colour.paper([(q[0] / SIDE) * m, (1 - q[1] / SIDE) * m]); });
    // an image with its corners at the places of p (left, top), q (right, top) and r (left, bottom)
    function spread(on, address, wide, tall, p, q, r) {
      placed(on, [0, 0, wide, tall], address).setAttribute("transform", "matrix(" + [(q[0] - p[0]) / wide, (q[1] - p[1]) / wide, (r[0] - p[0]) / tall, (r[1] - p[1]) / tall, p[0], p[1]].join(" ") + ")");
    }
    faces.forEach(function (face) {
      if (face.length < 3) return;
      var n = cross(minus(face[1], face[0]), minus(face[2], face[0])), near, drawn = face.map(px);
      n = dot(n, n) > 1e-18 ? unit(n) : [0, 0, 1];
      if (dot(n, minus(face[0], c)) < 0) n = scaled(n, -1);
      near = dot(n, to) > 0 || faces.length === 1;
      face.forEach(function (p, i) {
        var ends = [p, face[(i + 1) % face.length]], key = ends.map(function (q) { return q.map(function (v) { return (v + 1e-9).toFixed(6); }).join(); }).sort().join("|");
        (edges[key] = edges[key] || { ends: ends, sides: [] }).sides.push([n, near]);
      });
      var on = near ? front : back, d = dot(n, face[0]);
      var area = Math.abs(drawn.reduce(function (sum, p, i) { var q = drawn[(i + 1) % drawn.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
      if (area < 600) {
        // a small face, as a curved side is made of, has one colour
        var piece = on.polygon(drawn, "");
        piece.style.fill = piece.style.stroke = ink(colour.paper(middle(face)));
      } else if (Math.abs(n[2]) > 0.02) {
        var up = function (x, y) { return px([x, y, (d - n[0] * x - n[1] * y) / n[2]]); };
        spread(on.cutout(drawn), colour.floor, SIDE, SIDE, up(0, m), up(m, m), up(0, 0));
      } else {
        // an upright face: its colour changes along it alone
        var along = face.map(function (p) { return p[1] * n[0] - p[0] * n[1]; }), l = face[along.indexOf(Math.min.apply(null, along))], r = face[along.indexOf(Math.max.apply(null, along))], high = face.map(function (p) { return p[2]; }), top = Math.max.apply(null, high), low = Math.min.apply(null, high);
        spread(on.cutout(drawn), painted([0, 0, 60, 1], 1, function (q) { return colour.paper(mix(l, r, q[0] / 60)); }), 60, 1, px([l[0], l[1], top]), px([r[0], r[1], top]), px([l[0], l[1], low]));
      }
    });
    // the edges, and of a curved body its outline
    Object.keys(edges).forEach(function (key) {
      var e = edges[key], sides = e.sides, seen = sides.some(function (x) { return x[1]; }), sharp = sides.length < 2 || dot(sides[0][0], sides[1][0]) < 0.9 || sides[0][1] !== sides[1][1];
      if (!sharp) return;
      var p = px(e.ends[0]), q = px(e.ends[1]);
      view.line(p[0], p[1], q[0], q[1], seen ? "w-edge" : "w-edge w-far");
    });
    faces.forEach(function (face) {
      if (face.length > 2) view.polygon(face.map(px), "w-touch").setAttribute("data-body", "");
    });
    view.svg.querySelectorAll("[data-body]").forEach(function (e) {
      view.tip(e, "The feasible set on these three coordinates: every triple that some allowed decision has, in the colours of the 2D view.");
    });
  }

  /* The decision space on three coordinates, seen from the side: the feasible
     set as a body in the colours of the palette. */
  function deeper(pen, at, it, cut, sheet, s, rows, zoom, look, own, loose, parts) {
    var three = deepened(it, cut, s, rows, parts), on = three.on, here = three.here, m = three.most, colour = palette(pen, cut.most);
    var a = (look[0] * Math.PI) / 180, e = (look[1] * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a), ce = Math.cos(e), se = Math.sin(e), big = 0.52 * at[2] * zoom;
    var centre = own || centred(here, m, zoom), mid = [at[0] + at[2] / 2, at[1] + at[3] / 2 + 6];
    function turned(d) { return [d[0] * ca - d[1] * sa, -(d[2] * ce + (d[0] * sa + d[1] * ca) * se)]; }
    // the place on the drawing of a point of the three coordinates
    function px(p) {
      var q = turned(p.map(function (v, k) { return v / m - centre[k]; }));
      return [mid[0] + big * q[0], mid[1] + big * q[1]];
    }
    pen.text(at[0], at[1] - 12, NAMES[1], "w-title");
    var ground = pen.rect(at[0] - 30, at[1], at[2] + 60, at[3] + 30, "w-touch"), view = pen.window(at[0] - 34, at[1] - 6, at[2] + 64, at[3] + 42);
    ground.setAttribute("data-wheel", "spin");
    ground.setAttribute("data-pan", "pan1");
    view.svg.style.cursor = "grab";
    solidBody(view, feasible(it, on, m, loose), px, [-sa * ce, -ca * ce, se], colour, m);
    // the cube of the values a decision can have
    function line(p, q, cls) { p = px(p); q = px(q); return view.line(p[0], p[1], q[0], q[1], cls); }
    [0, 1, 2].forEach(function (k) {
      [[0, 0], [0, m], [m, 0], [m, m]].forEach(function (c, n) {
        var p = [0, 0, 0], q;
        p[(k + 1) % 3] = c[0];
        p[(k + 2) % 3] = c[1];
        q = p.slice();
        q[k] = m;
        line(p, q, n ? "w-axis w-faint" : "w-axis");
      });
      var end = [0, 0, 0], out;
      end[k] = m;
      out = turned(end.map(function (v) { return v / m; }));
      var q = px(end), far = Math.hypot(out[0], out[1]) || 1, to = [q[0] + (out[0] / far) * 13, q[1] + (out[1] / far) * 13];
      view.text(to[0], to[1] + 4, label(round(m, 2)), "w-tiny", "middle");
      view.text(own ? to[0] + (out[0] / far) * 6 : Math.max(at[0] - 22, Math.min(at[0] + at[2] + 22, to[0] + (out[0] / far) * 6)), to[1] + (out[1] > 0 ? 19 : -9), "\\(" + coordinate(it, "s", on[k]) + "\\)", "w-note", out[0] > 0.35 ? "end" : out[0] < -0.35 ? "start" : "middle");
    });
    if (sheet.plates || !it.smooth) cut.cells.forEach(function (cell) {
      if (!cell.v) return;
      var q = px(on.map(function (i) { return cell.s[i]; })), spot_ = view.circle(q[0], q[1], 5, "w-vertex");
      spot_.style.fill = ink(colour.full(cell.v));
      if (!sheet.plates) spot_.style.opacity = 0.45;
      pen.tip(spot_, "The solution of every z in the cell of this colour: \\(" + on.map(function (i) { return coordinate(it, "s", i) + " = " + round(cell.s[i], 3); }).join(",\\ ") + "\\)");
    });
    // the solution over the floor
    if (here[2] > 0.02 * m) line(here, [here[0], here[1], 0], "w-cut");
    var reach = (0.38 * m) / zoom, names = [];
    function through(dirs, cls, name, says, step) {
      if (!dirs.length || dirs.length > 2) return;
      function to(p, q) { return here.map(function (v, k) { return v + reach * (p * dirs[0][k] + (q ? q * dirs[1][k] : 0)); }); }
      var ends = dirs.length < 2 ? step ? [to(-0.15 / 0.38), to(1.15 / 0.38)] : [to(1.5), to(-1.5)] : [to(-1, -1), to(1, -1), to(1, 1), to(-1, 1)], drawn = ends.map(px), shape;
      if (dirs.length < 2) shape = view.line(drawn[0][0], drawn[0][1], drawn[1][0], drawn[1][1], cls + " w-along");
      else shape = view.polygon(drawn, cls + " w-plane");
      pen.tip(shape, says);
      if (!holds(view.bounds, px(here))) return;
      // its name at the end that is the farthest from the solution, inside the panel and clear of the other name
      var h = px(here), spots = drawn.slice().sort(function (p, q) { return dirs.length > 1 ? p[1] - q[1] : Math.hypot(q[0] - h[0], q[1] - h[1]) - Math.hypot(p[0] - h[0], p[1] - h[1]); }).map(function (e) {
        return [Math.max(at[0] - 6, Math.min(at[0] + at[2] + 6, e[0])), Math.max(at[1] + 12, Math.min(at[1] + at[3] + 10, e[1] + (e[1] < h[1] ? -5 : 13)))];
      });
      var spot = spots.filter(function (p) { return names.every(function (n) { return Math.abs(p[0] - n[0]) > 64 || Math.abs(p[1] - n[1]) > 14; }); })[0] || spots[0];
      names.push(spot);
      view.text(spot[0], spot[1], "\\(" + name + "\\)", "w-note " + cls + "-name", "middle");
    }
    return { deep: true, view: view, at: at, on: on, through: through, here: px(here), hold: view.bounds, spot: function (s) { return px(on.map(function (i) { return s[i]; })); },
      // a move of the three coordinates, drawn from the solution
      way: function (d, k) { var q = px(here.map(function (v, i) { return v + k * d[i]; })), p = px(here); return [q[0] - p[0], p[1] - q[1]]; }, reach: reach };
  }

  /* The requirement space: two rows of the program, the values it allows,
     where F takes each solution, and the slack that is left to b. */
  function requirement(pen, at, it, cut, sheet, s, rows, frame) {
    var colour = palette(pen, cut.most);
    var space = box(pen, at, NAMES[2], [rows[0].label, rows[1].label], frame, false, null, "pan2"), view = space.view;
    var p = space.px([rows[0].low, rows[1].low]), q = space.px([rows[0].high, Math.min(rows[1].high, 2 * frame[3])]);
    // an equality allows its bound alone, an inequality all that is below it
    var area = Math.abs(p[0] - q[0]) > 90 && Math.abs(p[1] - q[1]) > 24;
    pen.tip(view.rect(Math.min(p[0], q[0]) - 1.5, Math.min(p[1], q[1]) - 1.5, Math.abs(q[0] - p[0]) + 3, Math.abs(q[1] - p[1]) + 3, "w-allowed"), area ? "The values that the two rows allow: everything up to a bound \\(b\\) of an inequality, \\(F s \\le b\\)." : "The values that the two rows allow. An equality, \\(F s = b\\), allows its bound alone.");
    if (area) view.text((Math.max(p[0], at[0]) + Math.min(q[0], at[0] + at[2])) / 2, (Math.max(q[1], at[1]) + Math.min(p[1], at[1] + at[3])) / 2 + 4, "allowed: \\(F s \\le b\\)", "w-note w-ker-text", "middle");
    space.axes();
    function image(s) { return space.px(rows.map(function (r) { return r.value(s); })); }
    var here = image(s);
    rows.forEach(function (r, k) {
      if (!isFinite(r.high)) return;
      var e = space.px([rows[0].high, isFinite(rows[1].high) ? rows[1].high : 0]), left = at[0] + at[2] - e[0] < 70, gap = Math.max(0, r.high - r.value(s));
      var line = k ? [at[0], e[1], at[0] + at[2], e[1]] : [e[0], at[1], e[0], at[1] + at[3]];
      view.line(line[0], line[1], line[2], line[3], "w-ker w-thin");
      pen.tip(view.line(line[0], line[1], line[2], line[3], "w-touch"), "The bound \\(" + indexed("b", r.mark) + " = " + round(r.high, 3) + "\\) of " + r.label + "\nslack left: " + round(gap, 3));
      var said = "\\(" + indexed("b", r.mark) + " = " + round(r.high, 3) + "\\)";
      if (k) view.text(at[0] + 5, e[1] - 5, said, "w-note w-ker-text");
      else view.text(e[0] + (left ? -4 : 4), at[1] + 12, said, "w-note w-ker-text", left ? "end" : "start");
      if (gap > 1e-5 * (r.high || 1)) {
        var to = k ? [here[0], e[1]] : [e[0], here[1]], u = unit([to[0] - here[0], to[1] - here[1]]), long = Math.hypot(to[0] - here[0], to[1] - here[1]);
        if (long < 6) return;
        view.line(here[0], here[1], to[0], to[1], "w-slack");
        pen.tip(view.line(here[0], here[1], to[0], to[1], "w-touch"), "Slack: the room left in this row, " + round(gap, 3) + " before its value reaches the bound " + round(r.high, 3) + ".");
        view.text((here[0] + to[0]) / 2 + (k ? (here[0] > at[0] + 110 ? -14 : 14) : 0), (here[1] + to[1]) / 2 + (k ? 4 : -7), "slack \\(" + indexed("r", r.mark) + " = " + round(gap, 2) + "\\)", "w-note w-slack-text", k ? (here[0] > at[0] + 110 ? "end" : "start") : "middle");
      }
    });
    space.here = here;
    space.rows = rows;
    return space;
  }

  function axisNames(it, pair, mark) {
    return pair.map(function (i) { return "\\(" + coordinate(it, mark, i) + "\\)"; });
  }

  // the values of two coordinates, each with its name
  function both(it, pair, letter, values) { return "\\(" + pair.map(function (i, k) { return coordinate(it, letter, i) + " = " + round(values[k], 3); }).join(",\\ ") + "\\)"; }

  /* A range at another scale: around the value `at` when closer, and from 0 on
     when farther. */
  function closer(range, at, zoom) {
    if (zoom <= 1) return [range[0] / zoom, range[1] / zoom];
    var mid = at + ((range[0] + range[1]) / 2 - at) / zoom, half = (range[1] - range[0]) / 2 / zoom;
    return [mid - half, mid + half];
  }
  /* How far each space can be zoomed out: the prediction space has no end, only
     its window stays where z is allowed; a decision is never above 1; and a row
     never goes above the most that a decision can give it. */
  function widest(state, k) {
    var it = instance(state), pair = axes(state);
    if (!k) return 1e-3;
    if (k === 1) return it.smooth ? Math.min(1, plane(it, pair).most) : 1;
    return Math.min.apply(null, it.view(pair[0], pair[1], solution(state)).map(farthest));
  }
  function farthest(row) { return Math.min(1, row.to / (1.08 * row.most)); }
  function zoomed(state, k) { return Math.max(state.zoom[k], Math.min(1, widest(state, k))); }
  // what the decision space and the requirement space show
  function decided(it, cut, here, zoom) {
    var m = cut.most, range = it.smooth ? [-0.12 * m, 1.12 * m] : [-0.28, 1.28];
    return closer(range, here[0], zoom).concat(closer(range, here[1], zoom));
  }
  function decisionWindow(state) {
    var it = instance(state), pair = axes(state), s = solution(state);
    return moved(state, 1) || decided(it, plane(it, pair), [s[pair[0]], s[pair[1]]], zoomed(state, 1));
  }
  function required(cut, s, rows, zoom) {
    var tall = rows.map(function (r) { return closer([r.from, isFinite(r.high) ? r.to : Math.max(r.to, 1.4 * cut.most)], r.value(s), Math.max(zoom, farthest(r))); });
    return tall[0].concat(tall[1]);
  }
  /* The window that space k was moved to by hand, for these axes of this
     input: [x0, x1, y0, y1], and for the prediction space the corner of the
     grid it is solved on; with k = 3 the centre of the 3D decision space. */
  function shown(state) { return [state.problem, state.seed[state.problem], state.noise[state.problem], axes(state)].join(); }
  function moved(state, k) { return state.moved.of === shown(state) ? state.moved[k] : undefined; }
  function move(state, k, to) {
    var out = state.moved.of === shown(state) ? Object.assign({}, state.moved) : { of: shown(state) };
    if (to) out[k] = to;
    else delete out[k];
    return { moved: Object.keys(out).length > 1 ? out : {} };
  }
  /* The window as near to w as it may be: z where the program allows it, and
     the middle of the others on a value that a decision or a row can have. */
  function allowed(state, k, w) {
    var it = instance(state), pair = axes(state), s = solution(state), rows = it.view(pair[0], pair[1], s), most = plane(it, pair).most, out = w.slice();
    [0, 1].forEach(function (i) {
      var lo = w[2 * i], hi = w[2 * i + 1], by;
      if (!k) by = Math.max(0, it.range[0] - lo);
      else {
        var r = rows[i], low = k === 1 ? 0 : Math.min(0, r.value(s)), high = k === 1 ? most : Math.max(r.most, r.value(s), isFinite(r.high) ? r.high : 0), mid = (lo + hi) / 2;
        by = Math.max(low, Math.min(high, mid)) - mid;
      }
      out[2 * i] += by;
      out[2 * i + 1] += by;
    });
    return out;
  }
  /* The buttons beside the name of each space, and what they set. */
  var NAMES = ["a) Prediction space", "b) Decision space", "c) Requirement space"];
  function marksAt(k) { return BOX[k][0] + 8.2 * (NAMES[k].length - 3) + 19; }
  function buttons(pen, state, solid) {
    NAMES.forEach(function (name, k) {
      var x = marksAt(k), y = BOX[k][1] - 26;
      pen.button(x, y, "in", "in" + k, "Zoom in");
      var all = zoomed(state, k) <= widest(state, k) * 1.001, out = pen.button(x + 21, y, "out", "out" + k, all ? "All that is allowed here is in view" : "Zoom out");
      if (out && all) out.setAttribute("aria-disabled", "true");
      if (!pen.part) pen.button(x + 42, y, "full", "panel:" + k, "Enlarge this space alone");
    });
    function dimensions(k, acts, says, on) {
      var x = marksAt(k) + (pen.part ? 46 : 67), y = BOX[k][1] - 26;
      pen.button(x, y, "2D", acts[0], says[0], !on);
      pen.button(x + 28, y, "3D", acts[1], says[1] + " The wheel button, or Shift with the left one, turns it.", on);
    }
    dimensions(0, ["plan", "solid"], ["From above, on the axes of z: small cells of the grid where a step of z counts much", "As a surface: flat where a step of z counts the same everywhere, bent where not."], solid);
    dimensions(1, ["two", "three"], ["The two axes alone", "With a third coordinate."], !!state.deep);
  }
  var ZOOMS = { two: function () { return { deep: false }; }, three: function () { return { deep: true }; }, plan: function () { return { solid: false }; }, solid: function () { return { solid: true }; } };
  // a bent space is first shown as a surface, a flat one from above
  function surface(state, paper) { return state.solid === null ? !paper.flat : state.solid; }
  NAMES.forEach(function (_, k) {
    [["in", 1.5], ["out", 1 / 1.5]].forEach(function (way) {
      ZOOMS[way[0] + k] = function (state) {
        var zoom = state.zoom.slice(), next = Number((zoomed(state, k) * way[1]).toPrecision(4));
        zoom[k] = Math.abs(next - 1) < 0.01 ? 1 : Math.max(widest(state, k), Math.min(200, next));
        var own = moved(state, k), by = zoomed(state, k) / zoom[k], out = { zoom: zoom };
        if (own) {
          // at its widest the space is back to what it shows by itself
          if (k && zoom[k] <= widest(state, k) * 1.001) return Object.assign(out, move(state, k));
          own = allowed(state, k, [0, 1, 2, 3].map(function (i) { var mid = (own[i - (i % 2)] + own[i - (i % 2) + 1]) / 2; return mid + (own[i] - mid) * by; }));
          Object.assign(out, move(state, k, k ? own : own.concat(own[0], own[2])));
        }
        return out;
      };
    });
  });

  /* The three spaces at the state's solution, with the point z carried by the
     solver and by F. Both figures of the spaces start from them; `parts` are
     the two directions that a third coordinate is to hold apart. */
  var BOX = [[54, 30, 256, 256], [413, 30, 256, 256], [772, 30, 256, 256]];
  function spaces(pen, state, kind, parts) {
    var it = instance(state), pair = axes(state), cut = plane(it, pair, zoomed(state, 0), moved(state, 0)), z = [it.z[pair[0]], it.z[pair[1]]], s = solution(state), rows = it.view(pair[0], pair[1], s), mid;
    var paper = sheet(state, cut, kind, pen.quick);
    paper.kinks = it.smooth && state.rule === "none";
    var left = prediction(pen, BOX[0], it, cut, paper, axisNames(it, pair, "z"), z, state.view, surface(state, paper));
    if (state.deep) mid = deeper(pen, BOX[1], it, cut, paper, s, rows, zoomed(state, 1), state.look, moved(state, 3), state.rule !== "none", parts);
    else mid = decision(pen, BOX[1], it, cut, paper, axisNames(it, pair, "s"), s, rows, zoomed(state, 1), decisionWindow(state));
    var right = requirement(pen, BOX[2], it, cut, paper, s, rows, moved(state, 2) || required(cut, s, rows, zoomed(state, 2)));
    buttons(pen, state, surface(state, paper));
    return { it: it, pair: pair, cut: cut, z: z, s: s, rows: rows, paper: paper, left: left, mid: mid, right: right, p: left.px(z), q: mid.here, r: right.here,
      // which of the three points are in view
      seen: [holding(cut.window, z), holds(mid.hold || BOX[1], mid.here), holds(BOX[2], right.here)] };
  }
  function holds(at, p) { return p[0] >= at[0] && p[0] <= at[0] + at[2] && p[1] >= at[1] && p[1] <= at[1] + at[3]; }
  function points(pen, v) {
    if (v.seen[1]) {
      pen.circle(v.q[0], v.q[1], 9, "w-ring");
      pen.tip(pen.circle(v.q[0], v.q[1], 9, "w-touch"), "The solution \\(s^\\star(z)\\): " + both(v.it, v.pair, "s", [v.s[v.pair[0]], v.s[v.pair[1]]]));
    }
    if (v.seen[2]) pen.circle(v.r[0], v.r[1], 3, "w-dot");
    if (!v.seen[0]) return;
    pen.circle(v.p[0], v.p[1], 4.5, "w-dot");
    pen.text(v.p[0] - 8, v.p[1] + 14, "z", "w-math", "end");
    pen.tip(pen.handle(v.p[0], v.p[1], "z"), "The predicted z: " + both(v.it, v.pair, "z", v.z) + ". Drag it.");
  }

  /* z dragged to (x, y) in the prediction space with the metric `kind`; a map
     moved, or a view in three dimensions turned, by the way from where the drag
     began. A view turns against the hand. */
  function dragged(name, x, y, state, from, kind) {
    if (name.indexOf("pan") === 0) return panned(+name[3], x - from.at[0], y - from.at[1], from, kind);
    if (name === "turn" || name === "spin") {
      var key = name === "turn" ? "view" : "look", was = from.state[key], now = {};
      now[key] = [Math.round(was[0] - 0.6 * (x - from.at[0])) % 360, Math.round(Math.max(4, Math.min(86, was[1] + (name === "turn" ? 0.5 : -0.5) * (y - from.at[1]))))];
      return now;
    }
    var it = instance(state), pair = axes(state), cut = plane(it, pair, zoomed(state, 0), moved(state, 0)), at = BOX[0], edit = Object.assign({}, state.edit[state.problem]), paper = sheet(state, cut, kind), w = cut.window;
    var q = [Math.max(at[0] + 4, Math.min(at[0] + at[2] - 4, x)), Math.max(at[1] + 4, Math.min(at[1] + at[3] - 4, y))], p = !surface(state, paper) ? scales(at, w, true).back(q) : paper.scene && paper.scene.back([x, y]);
    if (!p) return null;
    p.forEach(function (v, k) { edit[pair[k]] = round(Math.max(it.range[0], w[2 * k], Math.min(w[2 * k + 1], v)), 3); });
    return put(state, "edit", edit);
  }

  /* Space k moved by (dx, dy) on the drawing from where `from` began. */
  function panned(k, dx, dy, from, kind) {
    var state = from.state, it = instance(state), pair = axes(state), hold = from.hold;
    if (!hold) {
      var cut = plane(it, pair, zoomed(state, 0), moved(state, 0)), s = solution(state), w;
      hold = from.hold = {};
      if (k === 1 && state.deep) {
        // along the screen: to the right and up, in the three coordinates
        var three = deepened(it, cut, s, it.view(pair[0], pair[1], s), from.parts), zoom = zoomed(state, 1), a = (state.look[0] * Math.PI) / 180, e = (state.look[1] * Math.PI) / 180, big = 0.52 * BOX[1][2] * zoom;
        hold.right = scaled([Math.cos(a), -Math.sin(a), 0], 1 / big);
        hold.up = scaled([Math.sin(a) * Math.sin(e), Math.cos(a) * Math.sin(e), Math.cos(e)], 1 / big);
        hold.centre = moved(state, 3) || centred(three.here, three.most, zoom);
      } else {
        w = !k ? cut.window.concat(cut.from) : (k === 1 ? decisionWindow(state) : moved(state, 2) || required(cut, s, it.view(pair[0], pair[1], s), zoomed(state, 2)));
        hold.window = w;
        var paper = !k && sheet(state, cut, kind), flat = scales(BOX[k], w, k < 2).scale;
        hold.back = !k && surface(state, paper) && paper.scene ? ground(paper, w) : function (d) { return [d[0] / flat[0], -d[1] / flat[1]]; };
      }
    }
    if (hold.centre) return move(state, 3, hold.centre.map(function (c, i) { return Math.max(0, Math.min(1, c - dx * hold.right[i] + dy * hold.up[i])); }));
    var by = hold.back([dx, dy]), to = [0, 1, 2, 3].map(function (i) { return hold.window[i] - by[i >> 1]; });
    return move(state, k, allowed(state, k, to).concat(hold.window.slice(4)));
  }
  /* The way on the axes of z that a way on the drawing of the surface is, at
     the middle of the window; less where the surface is seen at a low angle. */
  function ground(paper, w) {
    var scene = paper.scene, mid = [(w[0] + w[1]) / 2, (w[2] + w[3]) / 2], e = 0.01 * (w[1] - w[0]);
    function at(p) { return scene.on.sphere ? scene.on(p) : scene.see(p, 0.5); }
    var o = at(mid), a = at([mid[0] + e, mid[1]]), b = at([mid[0], mid[1] + e]), J = [[(a[0] - o[0]) / e, (b[0] - o[0]) / e], [(a[1] - o[1]) / e, (b[1] - o[1]) / e]];
    var A = J[0][0] * J[0][0] + J[1][0] * J[1][0], B = J[0][0] * J[0][1] + J[1][0] * J[1][1], C = J[0][1] * J[0][1] + J[1][1] * J[1][1], soft = 0.03 * (A + C);
    A += soft;
    C += soft;
    return function (d) {
      var u = J[0][0] * d[0] + J[1][0] * d[1], v = J[0][1] * d[0] + J[1][1] * d[1], det = A * C - B * B;
      return [(C * u - B * v) / det, (A * v - B * u) / det];
    };
  }

  // ---- the panels that set a program, a prediction or a true decision by hand

  function make(tag, cls, parent, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  /* The background that shows one flag or one digit of the sprites. */
  function flagged(e, c, w) {
    e.style.cssText = "width:" + w + "px;height:" + w / 2 + "px;background:url(" + FLAGS + ") " + -w * (c % 10) + "px " + (-w / 2) * Math.floor(c / 10) + "px / " + 10 * w + "px " + 5 * w + "px";
  }
  function digited(e, it, v, w) {
    e.style.cssText = "width:" + w + "px;height:" + w + "px;background:url(" + DIGITS + ") " + -w * it.copies[v] + "px " + -w * it.digits[v] + "px / " + COPIES * w + "px " + 10 * w + "px";
  }

  /* A number field for each coordinate of a vector like z: the matrix of all
     pairs of countries, the grid with its digits, or a numbered list. `of`
     gives { now: the values, base: the values before any was set by hand },
     and `write` what setting coordinate i to v does to the state. */
  function fields(parent, set, get, of, write) {
    var grid = make("div", "widget-fields", parent), line = make("p", "", parent), undo = make("button", "widget-link", line, "undo every change"), made = null, cells = [];
    undo.type = "button";
    undo.addEventListener("click", function () { set(write(get(), null)); });
    grid.addEventListener("change", function (ev) {
      var v = parseFloat(ev.target.value), i = +ev.target.dataset.i;
      if (!isNaN(v)) set(write(get(), i, v));
    });
    function field(i, parent, title) {
      var input = make("input", "", parent);
      input.type = "text";
      input.inputMode = "decimal";
      input.dataset.i = i;
      input.title = title;
      input.setAttribute("aria-label", title);
      return (cells[i] = input);
    }
    function build(it) {
      grid.replaceChildren();
      cells = [];
      grid.className = "widget-fields" + (it.flags ? " pairs" : it.digits ? " cells" : "");
      if (it.flags) {
        for (var r = -1; r < SIZE; r++) for (var c = -1; c < SIZE; c++) {
          if (r >= 0 && c > r) field(it.index[r * SIZE + c], grid, it.nodes[r] + " - " + it.nodes[c]);
          else {
            var head = make("span", r < 0 ? "top" : c < 0 ? "left" : "", grid);
            if ((r < 0) !== (c < 0)) {
              flagged(make("i", "", head), it.flags[r < 0 ? c : r], 24);
              head.title = it.nodes[r < 0 ? c : r];
            }
          }
        }
      } else if (it.digits) {
        var known = {};
        it.edges.forEach(function (e, i) { known[e[0] + (e[1] === e[0] + 1 ? "r" : "d")] = i; });
        for (var y = 0; y < 2 * GRID - 1; y++) for (var x = 0; x < 2 * GRID - 1; x++) {
          var v = Math.floor(y / 2) * GRID + Math.floor(x / 2);
          if (y % 2 === 0 && x % 2 === 0) digited(make("i", "", grid), it, v, 16);
          else if (y % 2 && x % 2) make("span", "", grid);
          else field(known[v + (x % 2 ? "r" : "d")], grid, "cells " + it.name(known[v + (x % 2 ? "r" : "d")]));
        }
      } else {
        it.z.forEach(function (_, i) { field(i, make("label", "", grid, i + 1 + ""), it.name(i)); });
      }
    }
    return function (state) {
      var it = instance(state), from = (it.drawn || it).key, v = of(state), changed = 0;
      if (made !== from) build(it);
      made = from;
      cells.forEach(function (cell, i) {
        var set = Math.abs(v.now[i] - v.base[i]) > 1e-9;
        if (document.activeElement !== cell) cell.value = round(v.now[i], 3);
        cell.classList.toggle("changed", set);
        changed += set;
      });
      line.hidden = !changed;
    };
  }

  /* The coordinates of z one by one, over the network's prediction. */
  function predictions(parent, set, get) {
    return fields(parent, set, get, function (state) {
      var it = instance(state);
      return { now: it.z, base: (it.drawn || it).z };
    }, function (state, i, v) {
      if (i === null) return put(state, "edit");
      var edit = Object.assign({}, state.edit[state.problem]);
      edit[i] = instance(state).edges ? Math.max(0, v) : v;
      return put(state, "edit", edit);
    });
  }

  /* The inequalities in TeX, each with what it says. The exact TSP keeps one
     for every part S; a relaxation those that the solver has generated. */
  function listedParts(it, below, exact) {
    return below.map(function (c) {
      if (!c[2] || (exact && !it.free)) return c;
      return ["\\(\\sum_{e \\subset S} s_e \\le " + (it.free ? "b_S" : "|S| - 1") + "\\) for " + it.parts.length + " parts \\(S\\)", "The parts S that a tour without these rows would close in a loop of its own. The solver has found them one after another; they are listed below, under the constraints to tweak."];
    });
  }

  /* The rows F and their bounds b, where the program has numbers to set. */
  function rowPanel(parent, set, get) {
    var made = null, cells = [], members = [], names = [];
    // a country put in a part S or taken out of it
    parent.addEventListener("click", function (ev) {
      var at = ev.target.dataset.member;
      if (!at) return;
      var state = get(), it = instance(state), given = Object.assign({}, state.given[state.problem]), k = at.split(",")[0], v = Number(at.split(",")[1]), S = it.parts[k].part;
      given.s = Object.assign({}, given.s);
      given.s[k] = S.indexOf(v) < 0 ? S.concat(v).sort(function (a, b) { return a - b; }) : S.filter(function (u) { return u !== v; });
      set(put(state, "given", given));
    });
    parent.addEventListener("change", function (ev) {
      var v = parseFloat(ev.target.value), key = ev.target.dataset.key, state = get();
      if (isNaN(v) || !key) return;
      var it = instance(state), given = Object.assign({}, state.given[state.problem]), at = key.split(":");
      if (at.length < 2) given[key] = Math.max(1e-6, v);
      else {
        given[at[0]] = Object.assign({}, given[at[0]]);
        given[at[0]][at[1]] = Math.max(at[0] === "b" && !it.edges ? 0.1 : 0, v);
        // the graph's own number is no change
        if (it.edges && v === (at[0] === "b" ? it.degree : at[0] === "h" ? Math.max(0, it.parts[at[1]].part.length - 1) : 1)) delete given[at[0]][at[1]];
        if (!Object.keys(given[at[0]]).length) delete given[at[0]];
      }
      set(put(state, "given", Object.keys(given).length ? given : undefined));
    });
    // a number that can be set: its key in `given`, and where its value is read
    function field(key, parent, title, value) {
      var input = make("input", "", parent);
      input.type = "text";
      input.inputMode = "decimal";
      input.dataset.key = key;
      input.setAttribute("aria-label", title);
      Widget.tip(input, title);
      cells.push({ input: input, value: value, at: key.split(":") });
    }
    /* The parts S under the same columns: a dot where a country is in S, and
       the bound on the edges inside it. */
    function sets(grid, it) {
      it.parts.forEach(function (_, k) {
        names.push(make("span", "name", grid, "part " + (k + 1)));
        make("span", "open set", grid);
        it.nodes.forEach(function (name, v) {
          var b = make("button", "member", grid);
          b.type = "button";
          b.dataset.member = k + "," + v;
          b.setAttribute("aria-label", name + " in part " + (k + 1));
          members.push({ button: b, name: name, k: k, v: v });
        });
        make("span", "close set", grid);
        make("span", "times", grid, "edges \u2264").title = "";
        field("h:" + k, grid, "The most edges that the decision may have inside part " + (k + 1), function (it) { return it.parts[k].high; });
        grid.lastChild.classList.add("bound");
      });
    }
    /* Rows of F as they stand in the program, [ _ _ _ ] s = _, under the names
       of their columns. A row: its name, a field for each column or null, the
       relation and the field of its bound. */
    function matrix(columns, rows) {
      var grid = make("div", "widget-matrix", parent);
      grid.style.gridTemplateColumns = "max-content 5px repeat(" + columns.length + ", minmax(20px, " + (columns.length < 20 ? "44px" : "1fr") + ")) 5px max-content 44px";
      ["name", ""].forEach(function (cls) { make("span", cls, grid); });
      columns.forEach(function (name) { make("span", "turned", grid, name); });
      ["", "times", "bound"].forEach(function (cls) { make("span", cls, grid); });
      rows.forEach(function (row) {
        make("span", "name", grid, row.name);
        make("span", "open", grid);
        row.cells.forEach(function (c) {
          if (c) field(c[0], grid, c[1], c[2]);
          else make("span", "", grid);
        });
        make("span", "close", grid);
        Widget.say(make("span", "times", grid), "\\(s " + row.relation + "\\)");
        field(row.bound[0], grid, row.bound[1], row.bound[2]);
        grid.lastChild.classList.add("bound");
      });
      return grid;
    }
    function build(it, b, state) {
      parent.replaceChildren();
      cells = [];
      members = [];
      names = [];
      if (it.edges) {
        // the columns: the other end of each edge, or the edges themselves where there are few
        var two = it.view.apply(null, axes(state)), few = it.nodes.length > 100, seen = [];
        two.forEach(function (row) { row.row.at.forEach(function (e) { if (seen.indexOf(e) < 0) seen.push(e); }); });
        function edge(row, e) {
          var k = row.row.at.indexOf(e), v = row.node;
          return k < 0 ? null : ["w:" + v + "," + e, "The entry of F in the row of " + it.nodes[v] + " for the edge " + it.name(e), function (it) { return it.table[v].row.v[k]; }];
        }
        var grid = matrix(few ? seen.map(it.name) : it.nodes, two.map(function (row) {
          var v = row.node;
          return {
            name: it.nodes[v], relation: "=", bound: ["b:" + v, "b of " + row.label, function (it) { return it.table[v].high; }],
            cells: few ? seen.map(function (e) { return edge(row, e); }) : it.nodes.map(function (_, n) {
              return n === v ? null : edge(row, row.row.at.find(function (e) { return it.edges[e].indexOf(n) >= 0; }));
            }),
          };
        }));
        make("p", "widget-rest", parent, "Each " + (few ? "cell" : "country") + " has a row: the edges that meet there add up to " + it.degree + ". Shown are the two of the axes; the other " + (it.nodes.length - 2) + " read the same.");
        parent.insertBefore(parent.lastChild, grid);
        if (it.parts.length) {
          grid.classList.add("with-sets");
          make("p", "between", grid, "Parts S, each with a dot at its countries: the decision may not close a loop inside, so it has at most |S| - 1 edges there.");
          sets(grid, it);
          var line = make("p", "", parent), one = make("button", "widget-link", line, "add a part S");
          one.type = "button";
          one.addEventListener("click", function () {
            var state = get(), it = instance(state), given = Object.assign({}, state.given[state.problem]), ends = axes(state).reduce(function (all, i) { return all.concat(it.edges[i]); }, []);
            given.s = Object.assign({}, given.s);
            given.s[it.parts.length] = ends.filter(function (v, i) { return ends.indexOf(v) === i; }).sort(function (a, b) { return a - b; });
            set(put(state, "given", given));
          });
        }
      } else if (it.W) {
        matrix(it.z.map(function (_, i) { return String(i + 1); }), it.W.map(function (_, r) {
          return {
            name: it.table[r].label, relation: "\\le", bound: ["b:" + r, "b of " + it.table[r].label, function (it) { return it.b[r]; }],
            cells: it.z.map(function (_, i) { return ["w:" + r + "," + i, "What " + it.name(i) + " uses of " + it.table[r].label, function (it) { return it.W[r][i]; }]; }),
          };
        }));
      } else {
        var line = make("div", "widget-inline", parent);
        Widget.say(make("span", "", line), it.gamma ? "\\(s^\\top \\Sigma\\, s \\le \\gamma =\\)" : "\\(\\max_s\\ z^\\top s - \\frac{\\lambda}{2} s^\\top \\widehat{\\Sigma}\\, s,\\quad \\lambda =\\)");
        if (it.gamma) field("gamma", line, "The cap on the risk", function (it) { return it.gamma; });
        else field("lambda", line, "The weight of the risk", function (it) { return it.lambda; });
        Widget.say(make("p", "", parent), it.gamma ? "\\(\\mathbf{1}^\\top s \\le 1\\)" : "\\(\\mathbf{1}^\\top s = 1\\)");
      }
      // the bounds, which have no number to set
      Widget.say(make("p", "", parent), b.below[b.below.length - 1][0]);
      if (b.own) Widget.say(make("p", "", parent), b.own);
      var line = make("p", "", parent), undo = make("button", "widget-link", line, "undo every change");
      undo.type = "button";
      undo.addEventListener("click", function () { set(put(get(), "given")); });
    }
    return function (state) {
      var it = instance(state);
      var key = state.problem + !!(window.MathJax && MathJax.tex2chtml) + (it.edges ? it.view.apply(null, axes(state)).map(function (r) { return r.label; }).join() + it.parts.length : "");
      if (made !== key) build(it, BENCH[state.problem], state);
      made = key;
      var given = state.given[state.problem] || {}, s = names.length && solution(state);
      members.forEach(function (c) {
        var S = it.parts[c.k].part, has = S.indexOf(c.v) >= 0;
        c.button.setAttribute("aria-pressed", has);
        Widget.tip(c.button, c.name + (has ? " is in part " : " is not in part ") + (c.k + 1) + ". Click to " + (has ? "take it out." : "put it in."));
      });
      names.forEach(function (e, k) {
        var r = it.parts[k], value = r.value(s);
        e.classList.toggle("tight", r.part.length > 1 && met(r, s));
        Widget.tip(e, "\\(S_{" + (k + 1) + "}\\): " + (r.part.map(function (v) { return it.nodes[v]; }).join(", ") || "empty") + ".\nThe decision has " + round(value, 2) + " edges inside, at most " + round(r.high, 2) + " are allowed" + (met(r, s) ? ": the row is tight." : "."));
      });
      cells.forEach(function (c) {
        if (document.activeElement !== c.input) c.input.value = round(c.value(it), 6);
        c.input.classList.toggle("changed", c.at.length < 2 ? c.at[0] in given : c.at[1] in (given[c.at[0]] || {}));
      });
    };
  }

  /* What the two axes of the spaces are. An axis of a graph problem is a pair
     of nodes, picked one after the other. */
  function axisPanel(parent, set, get) {
    var rows = [0, 1].map(function (k) {
      var row = make("div", "widget-axis" + (k ? " second" : ""), parent);
      var head = make("div", "widget-label", row), name = make("span", "", head);
      Widget.die(head, "Draw another coordinate of z for axis " + (k + 1), function () { drawn(k); });
      return { head: name, chips: make("div", "widget-chips", row), first: null, k: k };
    });
    function choose(k, i) {
      var pair = axes(get()).slice();
      if (i < 0 || pair[1 - k] === i) return;
      pair[k] = i;
      set(put(get(), "axes", pair));
    }
    // another coordinate at random, one that the solution depends on in view
    function drawn(k) {
      var it = instance(get()), pair = axes(get()), next = null;
      for (var i = 0; i < 12; i++) {
        var to = pair.slice();
        to[k] = Math.floor(it.z.length * Math.random());
        if (to[k] === pair[0] || to[k] === pair[1]) continue;
        next = to[k];
        var values = plane(it, to).cells.map(function (c) { return c.v ? c.v[k] : Math.random(); });
        if (Math.max.apply(null, values) > Math.min.apply(null, values)) break;
      }
      if (next !== null) choose(k, next);
    }
    function pick(row, n) {
      var it = instance(get()), first = row.first;
      if (!it.edges) return choose(row.k, n);
      row.first = first === null ? n : null;
      if (first !== null && first !== n) {
        choose(row.k, it.edges.findIndex(function (e) { return (e[0] === first && e[1] === n) || (e[0] === n && e[1] === first); }));
      }
      paint(get());
    }
    function paint(state) {
      var it = instance(state), pair = axes(state);
      rows.forEach(function (row) {
        var of = state.problem + (it.edges ? state.seed[state.problem] : "");
        if (row.chips.dataset.of !== of) {
          row.chips.dataset.of = of;
          row.first = null;
          row.chips.replaceChildren();
          row.chips.classList.toggle("widget-grid", !!it.digits);
          parent.classList.toggle("widget-pair", !!it.digits);
          (it.nodes || it.z).forEach(function (_, n) {
            var chip = make("button", "widget-chip", row.chips);
            chip.type = "button";
            chip.title = it.nodes ? it.nodes[n] : it.name(n);
            if (it.flags) flagged(make("i", "", chip), it.flags[n], 22);
            else if (it.digits) digited(make("i", "", chip), it, n, 9);
            else chip.textContent = n + 1;
            chip.setAttribute("aria-label", chip.title);
            chip.addEventListener("click", function () { pick(row, n); });
          });
        }
        var on = row.first !== null ? [row.first] : it.edges ? it.edges[pair[row.k]] : [pair[row.k]];
        row.head.textContent = "axis " + (row.k + 1) + ": " + (row.first !== null ? it.nodes[row.first] + " - pick " + (it.digits ? "a neighbour" : "the second one") : it.name(pair[row.k]));
        Array.from(row.chips.children).forEach(function (chip, n) { chip.setAttribute("aria-pressed", on.indexOf(n) >= 0); });
      });
    }
    return paint;
  }

  // ---- the second figure: the forward pass in the three spaces

  function brief(v) { return Math.abs(v) < 5e-4 ? "0" : String(Number(v.toPrecision(3))); }
  function couple(v, pair) { return "(" + brief(v[pair[0]]) + ",\\ " + brief(v[pair[1]]) + ")"; }

  function boxed(state) { return !!instance(state).box; }
  function without(state) { return RULES[state.rule].both && !boxed(state) ? { rule: "none" } : {}; }
  /* Text that is set again only when it changes. */
  function filler(box) {
    var last = null;
    return function (said, hint) {
      var key = said + "|" + (hint || "") + !!(window.MathJax && MathJax.tex2chtml);
      if (key === last) return;
      last = key;
      box.replaceChildren();
      Widget.say(box, said);
      if (hint) Widget.tip(box, hint);
    };
  }
  /* The numbers of one formula in TeX, with two digits; one that is nothing
     beside the largest is 0. */
  function tidy(values, least) {
    var most = Math.max.apply(null, values.map(Math.abs)) || 1;
    return values.map(function (v) {
      if (Math.abs(v) < (least || 2e-3) * most || Math.abs(v) < 1e-12) return "0";
      var said = Number(v.toPrecision(3));
      if (Math.abs(said) >= 1e-5 && Math.abs(said) < 1e5) return String(said);
      var ten = Math.floor(Math.log10(Math.abs(said)));
      return Number((said / Math.pow(10, ten)).toPrecision(3)) + " \\cdot 10^{" + ten + "}";
    });
  }
  // a row of numbers, "[a b ...]"; rest says that other coordinates follow
  function listed(v, rest) { return "\\big[\\," + v.join("\\;\\;") + (rest ? "\\;\\;\\cdots" : "") + "\\,\\big]"; }
  function vector(v, rest) { return listed(tidy(v), rest) + "^\\top"; }
  function block(rows, rest) {
    var flat = [].concat.apply([], rows), most = Math.max.apply(null, flat.map(Math.abs)) || 1, all = tidy(flat, 5e-3 * Math.min(1, 1 / most)), n = rows[0].length;
    return "\\begin{bmatrix}" + rows.map(function (_, i) { return all.slice(n * i, n * (i + 1)).join("&") + (rest ? "&\\cdots" : ""); }).join("\\\\") + "\\end{bmatrix}";
  }
  function percent(v) { return (v > 0 && v < 0.005 ? "<1" : Math.round(100 * v)) + "%"; }
  function maths(tex) { return tex ? "\\(" + tex + "\\)" : ""; }

  /* A derivation as numbered steps, side by side over the whole row. A step:
     what it is, the equation it takes if it has one, its rows [left side,
     right side] with their = below each other, and more on it for the hover. */
  function derivation(parent) {
    var box = make("div", "widget-steps-by", parent), made = [];
    return function (steps) {
      steps.forEach(function (step, i) {
        if (!made[i]) {
          var e = make("div", "widget-step", box), head = make("div", "widget-step-head", e);
          make("b", "", head, i + 1 + ". ");
          made[i] = { e: e, head: filler(make("span", "", head)), eq: make("i", "", head), rows: filler(make("div", "widget-step-rows", e)) };
        }
        made[i].head(step.what, step.more);
        made[i].eq.textContent = step.eq ? " " + step.eq : "";
        made[i].rows("\\(\\begin{aligned}" + step.rows.map(function (r) { return r[0] + " &= " + r[1]; }).join("\\\\[3pt]") + "\\end{aligned}\\)", step.more);
        made[i].e.hidden = false;
      });
      made.slice(steps.length).forEach(function (m) { m.e.hidden = true; });
    };
  }

  /* A bar in its track: from the left end for a part of 0 to 1, or from the
     middle to either side where the part has a sign. */
  function fillBar(track, part, signed) {
    var bar = track.firstChild;
    part = Math.max(signed ? -1 : 0, Math.min(1, part));
    track.classList.toggle("signed", !!signed);
    bar.style.left = signed ? (part < 0 ? 50 * (1 + part) : 50) + "%" : 0;
    bar.style.width = (signed ? Math.max(0.8, 50 * Math.abs(part)) : 100 * part) + "%";
  }
  function track(parent) {
    var out = make("div", "widget-track", parent);
    make("b", "", out);
    return out;
  }

  /* The head of a box, after the letter the text names it by. */
  function headed(box, part) {
    var head = make("div", "widget-sub", box);
    head.setAttribute("data-part", part + ")");
    return filler(head);
  }
  /* A box with a head and two rows, for the two axes: a name, a bar and what
     it comes to. */
  function pairBox(parent, part) {
    var box = make("div", "widget-box", parent), head = headed(box, part);
    return { head: head, rows: [0, 1].map(function (k) {
      var name = filler(make("div", "widget-name", box)), row = make("div", "widget-value-row", box), bar = track(row);
      bar.classList.toggle("second", !!k);
      return { name: name, bar: bar, said: make("span", "widget-said", row) };
    }) };
  }
  /* A piece of the curved arrow between two boxes, with its tip if it ends. */
  function way(parent, path, tip) {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 48 48");
    svg.setAttribute("class", "widget-way");
    [["path", path, "line"]].concat(tip ? [["path", tip, "tip"]] : []).forEach(function (a) {
      var e = document.createElementNS("http://www.w3.org/2000/svg", a[0]);
      e.setAttribute("d", a[1]);
      e.setAttribute("class", a[2]);
      svg.appendChild(e);
    });
    parent.appendChild(svg);
  }

  /* Under the forward pass, from left to right: the two z, the program as the
     label on the curved arrow that takes them to s, and the two s it gives. The
     regulariser is chosen inside the formula. */
  function programPanel(parent, set, get) {
    parent.classList.add("widget-program");
    var from = pairBox(parent, "d");
    way(parent, "M2 40C20 40 30 14 48 10");
    var right = make("div", "widget-box widget-lines", parent), made = "";
    headed(right, "e")("the solver's problem", "Solved for the z of the black point.");
    way(parent, "M0 10C18 14 24 34 39 39", "M47 41L37 43.5L39.5 34.5Z");
    var to = pairBox(parent, "f");
    function part(cls) { return filler(make("span", cls, right)); }
    var aim = part(""), goal = make("div", "", right), said = filler(make("span", "", goal)), input = make("input", "widget-cell", goal), select = make("select", "widget-select", goal), groups = [0, 1].map(function () { return [part(""), make("div", "", right)]; });
    select.setAttribute("aria-label", "regulariser");
    Object.keys(RULES).forEach(function (key) {
      var option = make("option", "", select);
      option.value = key;
      option.textContent = key === "none" ? "0 (no regulariser)" : RULES[key].name;
    });
    select.addEventListener("change", function () { set({ rule: select.value }); });
    input.type = "text";
    input.inputMode = "decimal";
    input.setAttribute("aria-label", "the weight of the regulariser");
    Widget.tip(input, "The weight of the regulariser. Type a value; an empty box takes the usual one.");
    input.addEventListener("change", function () {
      var state = get(), v = parseFloat(input.value), tau = Object.assign({}, state.tau), key = state.problem + " " + state.rule;
      if (v > 0) tau[key] = v;
      else delete tau[key];
      set({ tau: tau });
    });

    return function (state) {
      var it = instance(state), b = BENCH[state.problem], none = state.rule === "none", pair = axes(state), cut = plane(it, pair), s = solution(state), rule = RULES[state.rule], tau = strength(state, it), dear = it.sense < 0, key = [state.problem, state.rule, it.free, (it.parts || []).length, !!(window.MathJax && MathJax.tex2chtml)].join();
      if (made !== key) {
        made = key;
        aim("\\(\\displaystyle " + (dear ? "\\max" : "\\min") + "_s\\)");
        said("\\(z^\\top s" + (it.lambda ? " - \\tfrac{\\lambda}{2} s^\\top \\widehat{\\Sigma} s" : "") + (dear ? " - " : " + ") + "{}\\)");
        select.value = state.rule;
        Array.from(select.options).forEach(function (o) { o.disabled = !!RULES[o.value].both && !it.box; });
        input.hidden = none;
        Widget.tip(select, (none ? "" : "\\(R(s) = " + rule.tex + "\\)\n") + rule.says);
        [it.free ? [["\\(F s = b\\)", b.own]] : b.equal || [], listedParts(it, b.below, none)].forEach(function (group, k) {
          groups[k][0](!group.length || (k && b.equal) ? "" : "\\(\\text{s.t.}\\)");
          groups[k][1].hidden = groups[k][1].previousSibling.hidden = !group.length;
          groups[k][1].replaceChildren();
          group.forEach(function (c) { Widget.tip(Widget.say(make("div", "", groups[k][1]), c[0]), c[1]); });
        });
      }
      if (document.activeElement !== input) input.value = tau;

      from.head("\\(z\\)\u2002predicted " + b.what);
      to.head("\\(s^\\star\\)\u2002" + b.got, b.share + (it.smooth || none ? "" : " The regulariser lets the solver settle in between."));
      var most = Math.max.apply(null, it.z.map(Math.abs));
      pair.forEach(function (i, k) {
        from.rows[k].name("\\(" + coordinate(it, "z", i) + "\\)", it.name(i));
        fillBar(from.rows[k].bar, it.z[i] / most, it.range[0] < 0);
        from.rows[k].said.textContent = round(it.z[i], 3);
        to.rows[k].name("\\(" + coordinate(it, "s", i) + "\\)", it.name(i));
        fillBar(to.rows[k].bar, s[i]);
        to.rows[k].said.textContent = percent(s[i]);
      });
    };
  }

  /* The regret of a decision: how much worse it is under the true z than the
     best one. */
  function worth(it, s) { return dot(it.truth, s) - (it.lambda ? (it.lambda / 2) * risk(it.S, s) : 0); }
  function ideal(it) {
    var from = it.drawn || it;
    return from.ideal || (from.ideal = it.solve(it.truth));
  }
  function diagonalOf(v) { return block([[v[0], 0], [0, v[1]]]); }

  /* How F, b and s come out, step by step, with the numbers of the two axes. */
  function forwardSteps(parent) {
    var derive = derivation(parent);
    return function (state) {
      var it = instance(state), none = state.rule === "none", pair = axes(state), cut = plane(it, pair), s = solution(state), rule = RULES[state.rule], tau = strength(state, it), dear = it.sense < 0, goal = dear ? "max" : "min", plus_ = dear ? " - " : " + ", steps = [];
      // the two rows in view: their numbers on the axes, their bounds and values
      var here = pair.map(function (a) { return s[a]; }), z = pair.map(function (a) { return it.z[a]; }), rows = it.view(pair[0], pair[1], s).map(function (r) {
        var g = r.gradient(s), on = pair.map(function (a) { var i = g.at.indexOf(a); return i < 0 ? 0 : g.v[i]; }), up = isFinite(r.high), turn = up ? 1 : -1, high = up ? r.high : -r.low, value = turn * r.value(s);
        on = scaled(on, turn);
        return { name: (up ? "" : "minus the ") + r.label, on: on, high: high, value: value, own: r.row ? on[0] * here[0] + on[1] * here[1] : null, slack: Math.abs(high - value) < 1e-5 * (r.high || 1) ? 0 : Math.max(0, high - value) };
      });
      var objective = "z^\\top s" + (it.lambda ? " - \\tfrac{\\lambda}{2} s^\\top \\widehat{\\Sigma} s" : "") + (none ? "" : plus_ + tidy([tau])[0] + "\\, R(s)");
      steps.push({ what: "the prediction, on the two axes", rows: [["z", vector(z, true)], ["", "\\big[\\," + pair.map(function (a) { return coordinate(it, "z", a); }).join("\\;\\;") + "\\;\\;\\cdots\\,\\big]^\\top"]], more: "z has " + it.z.length + " coordinates; the dots stand for the others." });
      steps.push({ what: "the two rows in view", rows: [["F", block(rows.map(function (r) { return r.on; }), true)], ["b", vector(rows.map(function (r) { return r.high; }))]], more: rows[0].name + "; " + rows[1].name + ": their entries on the two axes, and their bounds." });
      if (none && !it.smooth) {
        // the solver's choice: the total of each solution in view
        var all = cut.cells.map(function (c) { return { name: c.name, total: dot(it.z, c.s) }; }).sort(function (p, q) { return it.sense * (p.total - q.total); }).slice(0, 4);
        var digits = all.length > 1 ? Math.max(1, Math.min(4, 1 - Math.floor(Math.log10(Math.abs(all[1].total - all[0].total) || 1)))) : 2, total = dot(it.z, s);
        steps.push({ what: "the " + (dear ? "most value" : "least cost") + " with each pair of values", rows: all.map(function (c) { return ["z^\\top s_{" + c.name + "}", c.total.toFixed(digits)]; }), more: "For each pair of values that the two axes can have, the best decision that has them." });
        steps.push({ what: "the best of them is the decision", rows: [["s^\\star", "\\operatorname*{arg\\," + goal + "}_s\\, z^\\top s"], ["", vector(here, true)]], more: "Its total is the " + (dear ? "largest" : "smallest") + " above." });
        steps.push({ what: "its total, axis by axis", rows: [["z^\\top s^\\star", tidy([z[0]])[0] + " \\cdot " + tidy([here[0]])[0] + " + " + tidy([z[1]])[0] + " \\cdot " + tidy([here[1]])[0] + " + " + (total - dot(z, here)).toFixed(digits)], ["", total.toFixed(digits)]], more: "The last term is what all other coordinates add." });
      } else steps.push({ what: "the decision", rows: [["s^\\star", "\\operatorname*{arg\\," + goal + "}_s\\, " + objective], ["", vector(here, true)]], more: "Solved to ten digits by an interior point method, or by the active set method where nothing is added." });
      var F = it.table, held = F.filter(function (r) { return met(r, s); }), zero = s.filter(function (v) { return v < 1e-6; }).length, one = it.box ? s.filter(function (v) { return v > 1 - 1e-6; }).length : 0;
      steps.push({ what: "the rows at the decision", rows: [["F s^\\star", rows.every(function (r) { return r.own !== null; }) ? listed(rows.map(function (r) { var t = tidy([r.own, r.value - r.own, r.value]); return t[0] + " + " + t[1]; })) + "^\\top" : vector(rows.map(function (r) { return r.value; }))]].concat(rows.every(function (r) { return r.own !== null; }) ? [["", vector(rows.map(function (r) { return r.value; }))]] : []), more: "What the two axes add to each row, and what all others add." });
      steps.push({ what: "the slack to their bounds", rows: [["r", "b - F s^\\star"], ["", vector(rows.map(function (r) { return r.high; })) + " - " + vector(rows.map(function (r) { return r.value; }))], ["", vector(rows.map(function (r) { return r.slack; }))]], more: rows.every(function (r) { return !r.slack; }) ? "No slack: both rows are at their bound." : "The room that is left." });
      // a subtour row written out
      var loop = it.parts && it.parts.filter(function (r) { return r.part.length > 1; }).sort(function (p, q) {
        function near(r) { return pair.filter(function (a) { return r.row.at.indexOf(a) >= 0; }).length + (met(r, s) ? 0.5 : 0); }
        return near(q) - near(p);
      })[0];
      if (loop) steps.push({ what: "a subtour row, part " + (it.parts.indexOf(loop) + 1), rows: [["\\sum_{e \\subset S} s_e", tidy([loop.value(s)])[0] + " \\;\\le\\; " + tidy([loop.high])[0]]].concat(it.free ? [] : [["|S| - 1", loop.part.length + " - 1 = " + (loop.part.length - 1)]]), more: "S: " + loop.part.map(function (v) { return it.nodes[v]; }).join(", ") + "." });
      steps.push({ what: "what holds the decision", rows: [["|\\{k : r_k = 0\\}|", held.length + "\\text{ of }" + F.length + "\\text{ rows}"], ["|\\{i : s_i^\\star " + (none ? "= 0" : "< 10^{-6}") + "\\}|", zero + "\\text{ of }" + s.length]].concat(it.box ? [["|\\{i : s_i^\\star " + (none ? "= 1" : "> 1 - 10^{-6}") + "\\}|", String(one)]] : []), more: "The rows and the bounds that are tight. Where they are as many as the coordinates, the decision is a corner." });
      balance();
      if (!none && !rule.ball) steps.push({ what: "the curvature of the regulariser", rows: [["R(s)", rule.tex], ["H_R", tidy([tau])[0] + "\\, \\nabla^2 R(s^\\star)"], ["", diagonalOf(pair.map(function (a, k) { return tau * (rule.mass && k ? rule.mass : 1) * rule.d2(s[a], 1 - s[a]); }))]], more: "On the two axes. It sets the geodesics of the prediction space and, below, the metric that the regulariser brings along." });
      reply();
      derive(steps);

      /* The solve balances the slope of the objective against the pull of the
         rows and of the bounds. An integer solution has no multipliers, unless
         the relaxation comes to the same one. */
      function balance() {
        var c = certificate(state), p = it.program(it.z), K = (p.A || []).concat(p.G || []);
        if (rule.ball || c.s.some(function (v, i) { return Math.abs(v - s[i]) > 1e-3; })) return;
        var slope = pair.map(function (a, k) { return p.c[a] + (p.Q ? dot(p.Q[a], s) : 0) + (none ? 0 : tau * (rule.mass && k ? rule.mass : 1) * rule.d1(s[a], 1 - s[a])); });
        var pull = pair.map(function (a) { return K.reduce(function (sum, row, r) { var i = row.at.indexOf(a); return i < 0 ? sum : sum + c.nu[r] * row.v[i]; }, p.S ? 2 * c.nu[K.length] * dot(p.S[a], s) : 0); }), ends = pair.map(function (a) { return (it.box ? c.high[a] : 0) - c.low[a]; });
        steps.push({ what: "the slope of the objective there", rows: [["q", (dear ? "-z" : "z") + (it.lambda ? " + \\lambda \\widehat{\\Sigma} s^\\star" : "") + (none ? "" : " + " + tidy([tau])[0] + "\\, \\nabla R(s^\\star)")], ["", vector(slope)]], more: "The program as a minimum; on the two axes." });
        steps.push({ what: "met by the rows and the bounds", rows: [["q + F^\\top \\lambda + \\lambda_{\\mathrm{bound}}", vector(slope) + " \\\\ & \\quad {} + " + vector(pull) + " \\\\ & \\quad {} + " + vector(ends)], ["", vector([0, 1].map(function (k) { var v = slope[k] + pull[k] + ends[k]; return Math.abs(v) < 1e-5 * it.reach ? 0 : v; }))]], more: "The multipliers \\(\\lambda\\) of the solve: at the optimum nothing is left over. These are the multipliers that the weights read." });
      }
      // the slope of the solution itself: what backpropagation would use
      function reply() {
        var flat = none && !it.smooth, J = flat ? [[0, 0], [0, 0]] : regularised(state, it.z, { pair: pair }).slope.map(function (row) { return scaled(row, it.sense); });
        steps.push({ what: "the solver's own Jacobian", rows: [["\\frac{\\partial s^\\star}{\\partial z}", block(J)]], more: flat ? "Inside its region of the prediction space the decision does not move with z, so no gradient returns. This is what VSJ replaces." : "How the decision follows z on the two axes, from the last step of the solve." });
      }
    };
  }

  // the TeX of what is chosen for a part of VSJ, and what it says
  function chosen(key, value) {
    var option = RULE.choices.find(function (c) { return c.key === key; }).options.find(function (o) { return o.value === value; });
    return { tex: option.label.slice(2, -2), tip: option.tip };
  }

  /* Under the backward pass, read from right to left as the drawing above: the
     move that the loss asks of s, the Jacobian of VSJ as the label on the
     arrow back, and the step on z that each rule returns, as bars. */
  function jacobianPanel(parent) {
    parent.classList.add("widget-program", "widget-return");
    var left = make("div", "widget-box", parent), head = headed(left, "d"), grid = make("div", "widget-moves", left);
    way(parent, "M48 10C30 14 24 34 9 39", "M1 41L11 43.5L8.5 34.5Z");
    var middle = make("div", "widget-box widget-rule", parent);
    headed(middle, "e")("VSJ (Ours)", "The Jacobian with the settings below the figure.");
    var lines = [0, 1, 2].map(function () { return filler(make("div", "", middle)); });
    way(parent, "M46 40C28 40 18 14 0 10");
    var asks = pairBox(parent, "f");
    make("span", "", grid);
    var heads = [0, 1].map(function () { return filler(make("div", "widget-name", grid)); });
    make("span", "", grid);
    [0, 1].forEach(function () {
      var ends = make("div", "widget-sides", grid);
      make("span", "", ends, "lowers");
      make("span", "", ends, "raises");
    });
    var rows = KNOWN.map(function (r) {
      var name = make("span", "", grid, r.label), tracks = [0, 1].map(function () { return track(grid); });
      name.style.color = r.tone;
      tracks.forEach(function (t) { t.firstChild.style.background = r.tone; });
      return { name: name, tip: r.tip, tracks: tracks };
    });
    return function (state) {
      var it = instance(state), pair = axes(state), names = pair.map(function (a) { return it.name(a); }), noun = BENCH[state.problem].what, runs = running(state), ours = runs[runs.length - 1].m, length = function (v) { return Math.sqrt(dot(v, v)); };
      head("\\(-\\partial L / \\partial z\\)\u2002one step on the " + noun + ", by each rule", "The bars show two of the " + it.z.length + " coordinates. On all of them together every rule's step and VSJ's can be compared by the hover on its name.");
      heads.forEach(function (h, k) { h("\\(" + coordinate(it, "z", pair[k]) + "\\)", names[k]); });
      runs.forEach(function (r, i) {
        var full = size(r.m.alone), all = length(r.m.back);
        Widget.tip(rows[i].name, rows[i].tip + (r.key === "vsj" ? "" : all > 1e-12 ? "\nOn all " + it.z.length + " coordinates its step and VSJ's have the cosine " + (dot(r.m.back, ours.back) / all / length(ours.back)).toFixed(2) + "." : "\nIts step is zero here."));
        [0, 1].forEach(function (k) {
          var part = r.m.returned[k] / full;
          fillBar(rows[i].tracks[k], part, true);
          Widget.tip(rows[i].tracks[k], r.label + (Math.abs(part) < 0.01 ? " leaves" : part > 0 ? " raises" : " lowers") + " the " + noun + " of " + names[k] + ": \\(-\\partial L / \\partial " + coordinate(it, "z", pair[k]) + " = " + tidy([r.m.returned[k]])[0] + "\\). A full bar is the whole step of its prior.");
        });
      });
      // VSJ as it is set
      var strict = state.weighting === "same" && state.w >= 1, P = chosen("prior", state.prior), M = chosen("metric", state.metric);
      lines[0](strict ? "\\(J^\\star = \\big( I - M^{-1} F^\\top (F M^{-1} F^\\top)^\\dagger F \\big) P\\)" : "\\(J^\\star = (M + F^\\top \\Gamma F)^{-1} M P\\)", "The Jacobian of VSJ, " + "Eq. (1)" + (strict ? " at w = 1" : "") + ". It takes \\(\\partial L / \\partial s^\\star\\) back to z. The other rules have a prior, a metric and weights of their own.");
      lines[1]("\\(P = " + P.tex + ",\\)\u2003\\(M = " + M.tex + "\\)", "The prior: " + P.tip + "\nThe metric: " + M.tip);
      lines[2](state.weighting === "same" ? "\\(w = " + Number(state.w.toFixed(2)) + "\\) on every tight row" : "\\(w_k = \\lambda_k / (\\lambda_k + r_k + \\mu),\\) \\(\\mu = " + Number(Math.pow(10, state.mu).toPrecision(2)) + "\\)", state.weighting === "same" ? "How strictly each tight row is kept: 0 not at all, 1 exactly." : "From the multiplier and the slack of each inequality and bound. An equality has \\(w = 1\\).");
      asks.head("\\(-\\partial L / \\partial s^\\star\\)\u2002asked by the loss", "The move of the decision that lowers the loss the fastest. The tip of the white arrow sets it by hand.");
      var most = Math.max(Math.abs(ours.asked[0]), Math.abs(ours.asked[1])) || 1;
      pair.forEach(function (i, k) {
        asks.rows[k].name("\\(-\\partial L / \\partial " + coordinate(it, "s", i) + "\\)", it.name(i));
        fillBar(asks.rows[k].bar, ours.asked[k] / most, true);
        asks.rows[k].said.textContent = round(ours.asked[k], 3);
      });
    };
  }

  /* The gradient that VSJ returns, step by step, with the numbers of the two
     axes: the loss and its slope, P and M, the rows with their weights, then Eq. (1),
     or its limit at w = 1 where no inverse is left, and the way back to z. */
  function backwardSteps(parent) {
    var derive = derivation(parent);
    return function (state) {
      var it = instance(state), pair = axes(state), m = backward(state), c = certificate(state), mu = Math.pow(10, state.mu), adaptive = state.weighting === "adaptive", own = state.push[state.problem], n = it.z.length, g = scaled(m.asked, -1), steps = [];
      var truth = it.lambda ? "z_{\\mathrm{true}} - \\lambda \\widehat{\\Sigma} s^\\star" : "z_{\\mathrm{true}}", best = ideal(it), now = it.sense * (worth(it, m.s) - worth(it, best));
      if (it.sense < 0) truth = it.lambda ? "-(" + truth + ")" : "-" + truth;
      function few(v) { return tidy([v])[0]; }
      var places = Math.max(1, Math.min(6, 2 - Math.floor(Math.log10(Math.abs(now) || 1))));
      steps.push({ what: "the loss: the regret", rows: [["L", it.sense > 0 ? worth(it, m.s).toFixed(places) + " - " + worth(it, best).toFixed(places) : worth(it, best).toFixed(places) + " - " + worth(it, m.s).toFixed(places)], ["", now.toFixed(places)]], more: "Under the true z: the objective of the decision against that of the best decision." });
      steps.push({ what: "its slope on the decision", rows: [["\\frac{\\partial L}{\\partial s^\\star}", own ? "\\text{set by hand}" : truth], ["", vector(g, true)]], more: "The regret is the objective of \\(s^\\star\\) under the true z, so its slope is the true z." });
      var M = m.N2.map(function (v) { return 1 / v; }), P = m.P2.map(function (p) { return it.sense * p; }), MP = [M[0] * P[0], M[1] * P[1]];
      steps.push({ what: "the metric and the prior", rows: [["M", chosen("metric", state.metric).tex + " = " + diagonalOf(M)], ["P", (it.sense < 0 ? "-(" : "") + chosen("prior", state.prior).tex + (it.sense < 0 ? ")" : "") + " = " + diagonalOf(P)]], more: "As set below, on the two axes." + (it.sense < 0 ? " In a maximisation the decision grows with z, which turns the sign of the prior." : "") });
      steps.push({ what: "the answer of the prior alone", rows: [["P^\\top \\frac{\\partial L}{\\partial s^\\star}", diagonalOf(P) + vector(g)], ["", vector([P[0] * g[0], P[1] * g[1]])]], more: "What would return to z if no row were kept." });

      // the rows that bear on the axes and the nearest bound of each: multiplier, slack and weight
      var kept = m.rows.map(function (r) {
        var k = it.table.indexOf(r[2]);
        return { on: pair.map(function (a) { var i = r[0].at.indexOf(a); return i < 0 ? 0 : r[0].v[i]; }), g: r[1], equal: r[2].equal, press: Math.max(0, c.nu[k] * (r[2].unit || 1)), slack: Math.max(0, r[2].high - r[2].value(c.s)), name: r[2].label };
      }).filter(function (r) { return weight(r.g) > 5e-3 && (r.on[0] || r.on[1]); }).sort(function (p, q) { return weight(q.g) - weight(p.g); }).slice(0, 3);
      var tight = m.rows.filter(function (r) { return weight(r[1]) > 5e-3; }).length, parts = kept.concat(pair.map(function (a) {
        var v = c.s[a], up = it.box && c.high[a] / (1 - v + mu) > c.low[a] / (v + mu);
        return { g: m.bounds[a], press: up ? c.high[a] : c.low[a], slack: up ? 1 - v : v, name: it.name(a) + (up ? " at most 1" : " at least 0") };
      })), names = parts.map(function (p, k) { return (k + 1) + ": " + p.name; }).join("\n");
      if (kept.length) steps.push({ what: "the tight rows that meet the axes", rows: [["F", block(kept.map(function (r) { return r.on; }), true)], ["", "\\text{" + kept.length + " of " + tight + " rows} \\times " + n]], more: kept.map(function (r) { return r.name; }).join("; ") });
      if (adaptive) {
        steps.push({ what: "the multipliers of the solve", rows: [["\\lambda", listed(parts.map(function (p) { return p.equal ? "\\cdot" : few(p.press); })) + "^\\top"]], more: "How hard the objective presses on each, in order:\n" + names + "\nAn equality is kept exactly and needs none." });
        steps.push({ what: "their slack and the temperature", rows: [["r", listed(parts.map(function (p) { return p.equal ? "\\cdot" : few(p.slack); })) + "^\\top"], ["\\mu", few(mu)]], more: "In the same order:\n" + names });
      }
      steps.push({ what: adaptive ? "the weights, from the solve" : "the weights, as set", rows: [["w", adaptive ? listed(parts.map(function (p) { return p.equal ? "1" : "\\tfrac{" + few(p.press) + "}{" + few(p.press + p.slack + mu) + "}"; })) + "^\\top" : listed(parts.map(function (p) { return few(weight(p.g)); })) + "^\\top"]].concat(adaptive ? [["", listed(parts.map(function (p) { return few(weight(p.g)); })) + "^\\top"]] : []), more: (adaptive ? "\\(\\lambda / (\\lambda + r + \\mu)\\), in the order\n" : "In the order\n") + names });
      steps.push({ what: "the stiffness of each", rows: [["\\gamma", "\\tfrac{w}{1 - w}"], ["", listed(parts.map(function (p) { return p.g === Infinity ? "\\infty" : few(p.g); })) + "^\\top"]], more: "The diagonal of \\(\\Gamma\\). A row with \\(\\infty\\) is kept exactly." });

      var J = [[m.block[0][0], m.block[1][0]], [m.block[0][1], m.block[1][1]]], det = J[0][0] * J[1][1] - J[0][1] * J[1][0];
      if (Math.abs(det) > 1e-4 * (Math.abs(P[0] * P[1]) || 1)) {
        // what the constraints add to M on the two axes, once the other coordinates have followed
        var A = [[(MP[0] * J[1][1]) / det, (-MP[0] * J[0][1]) / det], [(-MP[1] * J[1][0]) / det, (MP[1] * J[0][0]) / det]], deep = A[0][0] * A[1][1] - A[0][1] * A[1][0];
        steps.push({ what: "what the rows add to the metric", rows: [["F^\\top \\Gamma F", block([[A[0][0] - M[0], A[0][1]], [A[1][0], A[1][1] - M[1]]])]], more: "On the two axes, after the other " + (n - 2) + " coordinates have followed (a Schur complement)." });
        steps.push({ what: "their sum", rows: [["M + F^\\top \\Gamma F", block(A)], ["\\det", few(deep)]], more: "On the two axes." });
        steps.push({ what: "its inverse", rows: [["(M + F^\\top \\Gamma F)^{-1}", block([[A[1][1] / deep, -A[0][1] / deep], [-A[1][0] / deep, A[0][0] / deep]])]] });
        steps.push({ what: "the Jacobian of VSJ,", eq: "Eq. (1)", rows: [["J^\\star", "(M + F^\\top \\Gamma F)^{-1} M P"], ["", block(J)]], more: "The inverse of the last step times \\(M P = " + diagonalOf(MP) + "\\)." });
      } else {
        var off = [[P[0] - J[0][0], -J[0][1]], [-J[1][0], P[1] - J[1][1]]];
        steps.push({ what: "the part of the prior across the rows", rows: [["M^{-1} F^\\top (F M^{-1} F^\\top)^\\dagger F P", block(off)]], more: "What a move of z would break. It is taken away." });
        steps.push({ what: "the Jacobian of VSJ,", eq: "Eq. (1) at w = 1", rows: [["J^\\star", block([[P[0], 0], [0, P[1]]]) + " - " + block(off)], ["", block(J)]], more: "The prior, less the part across the rows." });
      }
      var equal = m.rows.filter(function (r) { return r[1] === Infinity; });
      if (equal.length) steps.push({ what: "a check on the rows with weight 1", rows: [["\\max |F J^\\star|", few(pair.reduce(function (most, a) { var u = m.column(a); return equal.reduce(function (most, r) { return Math.max(most, Math.abs(along(r[0], u))); }, most); }, 0))]], more: "How much a change of the two \\(z\\) moves the " + equal.length + " rows that are kept exactly: zero, up to rounding." });

      // J' times the gradient on s: the two axes, and what comes from all others
      var back = scaled(m.returned, -1), mine = [0, 1].map(function (i) { return m.block[i][0] * g[0] + m.block[i][1] * g[1]; });
      steps.push({ what: "back to z: the two axes", rows: [["J^{\\star\\top} \\frac{\\partial L}{\\partial s^\\star}", block(m.block) + vector(g)], ["", vector(mine)]], more: "What the two axes return to themselves." });
      steps.push({ what: "with what all others add", rows: [["\\frac{\\partial L}{\\partial z}", vector(mine) + " + " + vector(minus(back, mine))], ["", vector(back)]], more: "The gradient that VSJ returns on the two axes." });
      // one training step, and the regret after it
      var length = Math.sqrt(dot(m.back, m.back));
      if (length > 1e-12) {
        var rate = (0.03 * Math.sqrt(dot(it.z, it.z))) / length, z = it.z.map(function (v, i) { return v + rate * m.back[i]; }), after = it.sense * (worth(it, it.solve(z)) - worth(it, best));
        steps.push({ what: "one training step", rows: [["z - \\eta \\frac{\\partial L}{\\partial z}", vector(pair.map(function (a) { return it.z[a]; })) + " - " + few(rate) + "\\," + vector(back)], ["", vector(pair.map(function (a) { return z[a]; }))]], more: "\\(\\eta\\) moves all of z by 3% of its length." });
        steps.push({ what: "the regret after it", rows: [["L", now.toFixed(places) + " \\;\\to\\; " + Math.max(0, after).toFixed(places)]], more: "The program solved again at the new z, and its decision judged under the true z." });
      }
      derive(steps);
    };
  }

  var PARTS = ["prediction space", "decision space", "requirement space"].map(function (name, k) { return { label: name, at: [BOX[k][0] - 54, 0, 324, 322] }; });

  Widget.register("vsj.spaces", {
    size: [1040, 322],
    label: "The forward pass: the predicted z as a point of the prediction space, its solution in the decision space with the slack to a bound, and the values of two rows in the requirement space",
    state: Object.assign({ zoom: [1, 1, 1], moved: {}, solid: null, deep: false, look: [-34, 22] }, START),
    shares: SHARED,
    acts: ZOOMS,
    numbers: programPanel,
    folds: [
      { label: "the optimization's derivations", tip: "How F, b and \\(s^\\star\\) come out, with the numbers of the two axes.", panel: forwardSteps },
      { label: "tweak the constraints \\(F\\) and their requirements \\(b\\)", tip: "Set the rows of the program and their bounds.", panel: rowPanel },
    ],
    settle: without,
    parts: PARTS,
    drag: function (name, x, y, state, from) { return dragged(name, x, y, state, from, state.rule === "none" ? "identity" : "hessian"); },

    draw: function (pen, state) {
      var v = spaces(pen, state, state.rule === "none" ? "identity" : "hessian"), it = v.it, none = state.rule === "none", dear = it.sense < 0;
      var seen = v.left.px(v.cut.truth);
      named(v.left, v.cut, v.paper, [v.p, seen, [seen[0] + 30, seen[1] - 9]]);
      // the other solutions go through F too
      if (v.mid.deep) {
        // the preimage of F s*: ker F through the solution
        var k = kernel(it, v.pair, v.mid.on, v.s);
        v.mid.through(k.dirs, "w-ker-of", "\\ker F", "\\(\\ker F\\): along it " + (k.held === 1 ? "the one row at its bound does not change" : "none of the " + k.held + " rows at their bound changes") + ", so F takes all of it to the same point of the requirement space. Here " + k.says + ".", k.step);
      }
      if (v.seen[0] && v.seen[1]) arc(pen, v.p, v.q, "solver", "w-ink", -46, 340, "The solver takes z to the decision \\(s^\\star(z)\\) of least cost" + (dear ? " (here: of most value)." : "."));
      if (v.seen[1] && v.seen[2]) arc(pen, v.q, v.r, "\\(F\\)", "w-ink", -46, 699, "F takes a decision to the values of its rows, to be compared with the bounds b.");
      points(pen, v);
    },
  });

  // ---- the third figure: the backward pass in the same spaces

  /* dL/ds at the solution. The loss is the regret, as in every benchmark of the
     paper: the objective of s under the true z, so that its slope is the true
     costs. The reader can set it on the two axes. */
  function gradient(state, s, pair) {
    if (state.twice) return minus(twin(state).from, twin(state).to);
    var it = instance(state), g = scaled(it.truth, it.sense), own = state.push[state.problem];
    if (it.lambda) g = g.map(function (v, i) { return v + it.lambda * dot(it.S[i], s); });
    if (own) pair.forEach(function (i, k) { g[i] = -own[k]; });
    return g;
  }

  /* The rows and bounds that the backward pass keeps, each with g = w / (1 -
     w): one weight for all that are tight, or one each from the multipliers
     and slacks of the solve, where an equality keeps w = 1. */
  function weighing(state, s) {
    var it = instance(state);
    if (state.weighting === "same") {
      var g = state.w >= 1 ? Infinity : state.w / (1 - state.w);
      if (curved(state)) {
        // from inside, a bound is only approached: it is met where its multiplier outweighs its slack
        var f = certificate(state), scale = it.reach;
        return {
          rows: it.table.map(function (r, k) { return [r.gradient(s), r.equal || f.nu[k] * (r.unit || 1) > scale * (r.high - r.value(s)) / r.high ? g : 0, r]; }).filter(function (r) { return r[2].equal ? met(r[2], s) : r[1] || !g; }),
          bounds: s.map(function (v, i) { return f.low[i] > scale * v || (it.box && f.high[i] > scale * (1 - v)) ? g : 0; }),
        };
      }
      return { rows: tight(it, s).map(function (r) { return [r.gradient(s), g, r]; }), bounds: s.map(function (v) { return v < 1e-9 || (it.box && v > 1 - 1e-9) ? g : 0; }) };
    }
    var c = certificate(state), mu = Math.pow(10, state.mu);
    return {
      rows: it.table.map(function (r, k) { return [r.gradient(s), r.equal ? (met(r, s) ? Infinity : 0) : Math.max(0, c.nu[k] * (r.unit || 1)) / (Math.max(0, r.high - r.value(c.s)) + mu), r]; }),
      bounds: c.s.map(function (v, i) { return c.low[i] / (v + mu) + (it.box ? c.high[i] / (1 - v + mu) : 0); }),
    };
  }
  function weight(g) { return g === Infinity ? 1 : g / (1 + g); }

  /* The rules, each in its colour. The last one takes the prior, the metric, the weights and the regulariser of the state. */
  var KNOWN = [
    { value: "identity", label: "Identity Update", tone: "var(--fig-prior)", tip: "The gradient returns unchanged: \\(P = -I\\), no rows.", with: { rule: "none", prior: "identity", metric: "identity", weighting: "same", w: 0 } },
    { value: "sparsemap", label: "SparseMAP", tone: "var(--fig-r1)", tip: "The quadratic regulariser gives both \\(M\\) and \\(P\\), and every tight row is kept strictly. On a linear program PEAR's base rule is the same.", with: { rule: "quadratic", prior: "hessian", metric: "hessian", weighting: "same", w: 1 } },
    { value: "optnet", label: "OptNet", tone: "var(--fig-r2)", tip: "The weighted quadratic \\(\\frac{1}{2} s^\\top Q s\\) gives both \\(M = Q\\) and \\(P = -Q^{-1}\\), here with a diagonal \\(Q\\); every tight row is kept strictly.", with: { rule: "weighted", prior: "hessian", metric: "hessian", weighting: "same", w: 1 } },
    { value: "entropy", label: "Entropy-KKT", tone: "var(--fig-r3)", tip: "The entropy gives both \\(M\\) and \\(P\\), and every tight row is kept strictly.", with: { rule: "entropy", prior: "hessian", metric: "hessian", weighting: "same", w: 1 } },
    { value: "barrier", label: "Log-barrier KKT", tone: "var(--fig-r4)", tip: "The log barrier gives both \\(M\\) and \\(P\\), and every tight row is kept strictly.", with: { rule: "barrier", prior: "hessian", metric: "hessian", weighting: "same", w: 1 } },
    { value: "vsj", label: "VSJ (Ours)", tone: "var(--fig-vsj)", tip: "Eq. (1) with the weights of the solve: equalities are kept exactly, inequalities by their multipliers. The prior and the metric are free to choose; both start as the identity." },
  ];
  // what each rule does in a state; the last answer is kept, as the drawing and the bars both ask
  var ran = { key: "", runs: [] };
  function running(state) {
    var key = instance(state).key + JSON.stringify([axes(state), strength(state, instance(state))].concat(["rule", "w", "weighting", "mu", "metric", "prior", "push"].map(function (k) { return state[k]; })));
    if (ran.key !== key) ran = { key: key, runs: KNOWN.map(function (r) { return { key: r.value, label: r.label, tone: r.tone, m: backward(Object.assign({}, state, r.with)) }; }) };
    return ran.runs;
  }
  function curved(state) { return state.rule !== "none"; }
  // whether the regulariser has a curvature for each coordinate alone
  function diagonal(state) { return curved(state) && !RULES[state.rule].ball; }

  var RULE = {
    size: [1040, 344],
    label: "The backward pass in the same spaces: the move the loss asks of the solution, the part that the tight rows let stay, the step that returns to the predicted z over the sheet of the metric, and the rows after the move",
    state: Object.assign({ w: 0.5, weighting: "adaptive", mu: -2, metric: "identity", prior: "identity", push: {}, zoom: [1, 1, 1], moved: {}, solid: null, deep: false, look: [20, 30] }, START),
    shares: SHARED,
    more: { label: "tweak \\(P\\), \\(M\\) and \\(w\\) of VSJ", tip: "Set the parts of the rule one by one. The regulariser is that of the figure above." },
    choices: [
      {
        key: "prior", label: "prior \\(P\\)", tip: "The Jacobian one would use without the rows.",
        options: [
          { label: "\\(-I\\)", value: "identity", tip: "The gradient on s becomes the gradient on z, unchanged." },
          { label: "\\(-M^{-1}\\)", value: "inverse", tip: "The steepest step in the metric M." },
          { label: "\\(-\\frac{1}{2} M^{-1}\\)", value: "half", tip: "Half the steepest step." },
          { label: "\\(-\\mathrm{diag}(\\sqrt{s^\\star})\\)", value: "tsallis", tip: "Coordinates that are 0 in the solution return nothing, small ones little." },
          { label: "\\(-\\mathrm{diag}(s^\\star)\\)", value: "entropy", tip: "The entropy's inverse curvature: a step in proportion to the solution." },
          { label: "\\(-\\mathrm{diag}(s^{\\star 2})\\)", value: "barrier", tip: "The log barrier's inverse curvature: small coordinates are held back more." },
          { label: "\\(-\\mathrm{diag}(s^\\star (1 - s^\\star))\\)", value: "binary", when: boxed, tip: "The binary entropy's inverse curvature: only undecided coordinates return a step, so it is 0 at a corner." },
          { label: "\\(-H_R^{-1}\\)", value: "hessian", when: diagonal, tip: "The inverse curvature of the regulariser; it needs one." },
        ],
      },
      {
        key: "metric", label: "metric \\(M\\)", tip: "What closest to the prior means. It sets the size of the cells of the purple grid over the prediction space.",
        options: [
          { label: "\\(I\\)", value: "identity", tip: "Every step counts the same, so the cells are square." },
          { label: "\\(\\mathrm{diag}(1, 3)\\)", value: "skew", tip: "The second axis counts three times, so the cells are longer along it." },
          { label: "\\(\\mathrm{diag}(1/\\sqrt{s^\\star})\\)", value: "tsallis", tip: "The curvature of the Tsallis entropy at the solution. Like the next ones it levels off below a tenth, as \\(s^\\star\\) can be 0." },
          { label: "\\(\\mathrm{diag}(1/s^\\star)\\)", value: "entropy", tip: "The entropy's curvature at the solution." },
          { label: "\\(\\mathrm{diag}(1/s^{\\star 2})\\)", value: "barrier", tip: "The log barrier's curvature at the solution." },
          { label: "\\(\\mathrm{diag}(1/s^\\star + 1/(1 - s^\\star))\\)", value: "binary", when: boxed, tip: "The binary entropy's curvature at the solution." },
          { label: "\\(\\mathrm{diag}(s^\\star)\\)", value: "cubic", tip: "The cubic's curvature at the solution: steps are short near 1 and long near 0." },
          { label: "\\(H_R\\)", value: "hessian", when: diagonal, tip: "The curvature of the regulariser; it needs one." },
        ],
      },
      {
        key: "weighting", label: "weights \\(w\\)", tip: "How strictly each row is kept: 0 not at all, 1 exactly.",
        options: [
          { label: "one for all tight rows", value: "same", tip: "Set it with the slider." },
          { label: "adaptive, one for each row", value: "adaptive", tip: "\\(w_k = \\lambda_k / (\\lambda_k + r_k + \\mu)\\) from the multiplier and the slack of each row and bound; \\(w = 1\\) for equalities." },
        ],
      },
    ],
    sliders: [
      { key: "w", label: "\\(w\\) of the tight rows", min: 0, max: 1, step: 0.01, ends: ["0: prior alone", "1: strict"], when: function (state) { return state.weighting === "same"; } },
      { key: "mu", label: "temperature \\(\\mu\\)", tip: "Larger \\(\\mu\\) loosens the inequalities.", min: -4, max: 2, step: 0.1, show: function (v) { return String(Number(Math.pow(10, v).toPrecision(2))); }, when: function (state) { return state.weighting === "adaptive"; } },
    ],
    parts: PARTS,
    acts: ZOOMS,
    numbers: jacobianPanel,
    folds: [{ label: "the computation's derivations", tip: "How VSJ comes to its \\(\\partial L / \\partial z\\), with the numbers of the two axes.", panel: backwardSteps }],
    settle: function (state) {
      // what the benchmark or the regulariser does not offer falls back to the identity
      var out = without(state), bare = !diagonal(Object.assign({}, state, out));
      function open(kind) { return (kind === "hessian" && bare) || (kind === "binary" && !boxed(state)) ? "identity" : kind; }
      return Object.assign(out, { metric: open(state.metric), prior: open(state.prior) });
    },
    drag: function (name, x, y, state, from) {
      if (name === "pan1" && state.deep) from.parts = from.parts || taken(backward(state));
      if (name !== "push") return dragged(name, x, y, state, from, state.metric);
      // the tip of the move that the loss asks for, in the scale it is drawn in
      var k = pushScale(state), q = scales(BOX[1], decisionWindow(state), true).px(axes(state).map(function (i) { return solution(state)[i]; }));
      return { push: put(state, "push", [(x - q[0]) / k, (q[1] - y) / k]).push };
    },

    // descent steps on the two axes with the returned gradient, until the solution changes
    frames: function () {
      var state = Object.assign({}, this.state), it = instance(state), pair = axes(state), z = [it.z[pair[0]], it.z[pair[1]]], first = solution(state), out = [];
      for (var i = 0, after = 0; i < 40 && after < 5; i++) {
        var edit = {};
        edit[pair[0]] = z[0];
        edit[pair[1]] = z[1];
        out.push(put(state, "edit", edit));
        var now = Object.assign({}, state, out[i]), v = backward(now);
        if (pair.some(function (k) { return v.s[k] !== first[k]; })) after++;
        else z = [z[0] + 0.015 * v.back[pair[0]], z[1] + 0.015 * v.back[pair[1]]];
      }
      return out;
    },

    draw: function (pen, state) {
      var runs = running(state), m = runs[runs.length - 1].m, v = spaces(pen, state, state.metric, taken(m));
      function said(d) { return "\\(" + couple(d, [0, 1]) + "\\)"; }

      // the prediction space: the step that each rule returns, along the sheet, against what its prior alone would
      var home = v.p;
      runs.forEach(function (r) {
        var k = 58 / size(r.m.alone) / v.left.scale[0], to = v.left.px([v.z[0] + r.m.returned[0] * k, v.z[1] + r.m.returned[1] * k]);
        stepTo(pen, v.left.view, v.p, to, "w-vsj", "What " + r.label + " returns to z, \\(-\\partial L / \\partial z\\): " + said(r.m.returned), r.tone);
        if (r.key === "vsj") home = to;
      });

      var c = pushScale(state);
      subspaces(pen, v, m, state, [v.q].concat([m.asked, m.kept].map(function (d) { return [v.q[0] + c * d[0], v.q[1] - c * d[1]]; })));
      var parts = v.mid.deep ? threefold() : twofold();

      // the same moves with a third coordinate
      function threefold() {
        function at3(d) { return v.mid.on.map(function (i) { return d[i]; }); }
        var asked = at3(m.whole), kept = at3(m.stays), k = (0.85 * v.mid.reach) / (Math.hypot(asked[0], asked[1], asked[2]) || 1), tip = v.mid.way(asked, k), held = v.mid.way(kept, k);
        function three(d) { return "\\((" + tidy(d).join(",\\ ") + ")\\)"; }
        return splitMove(pen, v, v.q, [v.q[0] + tip[0], v.q[1] - tip[1]], [v.q[0] + held[0], v.q[1] - held[1]], ASKED, [three(asked), three(kept), three(minus(asked, kept))]);
      }

      // the two axes alone
      function twofold() {
        return splitMove(pen, v, v.q, [v.q[0] + m.asked[0] * c, v.q[1] - m.asked[1] * c], [v.q[0] + m.kept[0] * c, v.q[1] - m.kept[1] * c], ASKED, [said(m.asked) + ". Drag its tip", said(m.kept), said(minus(m.asked, m.kept))]);
      }

      // the requirement space: what the part that is taken out would do to the rows
      var lost = minus(m.whole, m.stays), push = v.rows.map(function (r) { return along(r.gradient(v.s), lost); }), far = v.rows.map(function (_, i) { return push[i] * v.right.scale[i]; }), whole = v.rows.map(function (r, i) { return along(r.gradient(v.s), m.whole) * v.right.scale[i]; }), e = 62 / size(whole), end = [v.r[0] + far[0] * e, v.r[1] - far[1] * e];
      if (parts.gone && size(far) * e > 4) stepTo(pen, v.right.view, v.r, end, "w-out", "The push on the two rows that VSJ takes out: " + v.rows.map(function (r, i) { return r.label + " " + tidy(push)[i]; }).join(", "));

      // each part joined to its image: the kept one goes back to z, the other one is what F makes of it
      if (v.seen[0] && inMiddle(v, parts.held)) arc(pen, parts.held, home, "\\(J^{\\star\\top}\\)", "w-vsj", 46, 340, "\\(J^{\\star\\top}\\) takes the red part back to z. This guarantees a backward update that respects the constraints, each as strictly as its weight says.");
      if (inMiddle(v, parts.out) && v.seen[2] && parts.gone && size(far) * e > 4) arc(pen, parts.out, end, "\\(F\\)", "w-out", -46, 699, "F shows what this part does to the constraints. Without VSJ, the component of \\(\\partial L / \\partial s^\\star\\) that pushes the requirement space like this would be backpropagated as well.");
      points(pen, v);
      if (!pen.still && !v.mid.deep && v.seen[1]) pen.tip(pen.handle(v.q[0] + m.asked[0] * pushScale(state), v.q[1] - m.asked[1] * pushScale(state), "push"), "\\(-\\partial L / \\partial s^\\star = " + couple(m.asked, [0, 1]) + "\\). Drag it.");

      legend(pen, "asked by the loss");
    },
  };
  Widget.register("vsj.jacobian", RULE);

  function size(v) { return Math.hypot(v[0], v[1]) || 1; }
  /* The length on the drawing of a move by 1 in the decision space: the push of
     the benchmark's own loss takes what fits in the window, up to 105. */
  function pushScale(state) {
    var pair = axes(state), s = solution(state), at = BOX[1], q = scales(at, decisionWindow(state), true).px([s[pair[0]], s[pair[1]]]), own = put(state, "push"), g = gradient(Object.assign({}, state, own), s, pair), d = [-g[pair[0]], g[pair[1]]], long = size(d);
    if (!holds(at, q)) return 48 / long;
    var fit = [0, 1].reduce(function (m, k) { return Math.min(m, Math.abs(d[k]) < 1e-9 ? Infinity : ((d[k] > 0 ? at[k] + at[k + 2] - q[k] : q[k] - at[k]) - 10) / (Math.abs(d[k]) / long)); }, 105);
    return Math.max(30, fit) / long;
  }
  // an arrow from p to q that says what it is; `tone` takes the place of the colour of `cls`
  function stepTo(pen, view, p, q, cls, says, tone) {
    var arrow = view.arrow(p[0], p[1], q[0], q[1], cls);
    if (tone) [].concat(arrow).forEach(function (e) {
      e.style.stroke = tone;
      if (e.tagName === "polygon") e.style.fill = tone;
    });
    pen.tip(view.line(p[0], p[1], q[0], q[1], "w-touch"), says);
  }
  /* A move asked in the decision space, from p to `tip`: the part of it that VSJ
     keeps ends at `held`, and the rest goes from there to the tip. `says` are the
     three in numbers. */
  var ASKED = { name: "\\(-\\partial L / \\partial s^\\star\\)", says: "The move the loss asks for, \\(-\\partial L / \\partial s^\\star\\)" };
  function splitMove(pen, v, p, tip, held, asked, says) {
    var view = v.mid.view, long = Math.hypot(tip[0] - p[0], tip[1] - p[1]), gone = Math.hypot(tip[0] - held[0], tip[1] - held[1]) > 4;
    // the name stands beside the arrow, on the side away from the kept part; a part taken out on the same line moves to the other side
    var aside = long > 4 ? [-(tip[1] - p[1]) / long, (tip[0] - p[0]) / long] : [0, 0], off = aside[0] * (held[0] - p[0]) + aside[1] * (held[1] - p[1]), side = off > 0 ? -1 : 1, shift = Math.abs(off) < 7 ? scaled(aside, -9 * side) : [0, 0];
    var from = [held[0] + shift[0], held[1] + shift[1]], to = [tip[0] + shift[0], tip[1] + shift[1]];
    if (long > 4) {
      broad(view, p, tip);
      pen.tip(view.line(p[0], p[1], tip[0], tip[1], "w-touch"), asked.says + ": " + says[0]);
      view.text(p[0] + 0.62 * (tip[0] - p[0]) + aside[0] * 17 * side, p[1] + 0.62 * (tip[1] - p[1]) + aside[1] * 17 * side + 4, asked.name, "w-note", "middle");
    }
    if (gone) stepTo(pen, view, from, to, "w-out w-dots", "The part that VSJ takes out, because it changes the constraints that hold the solution: " + says[2]);
    if (Math.hypot(held[0] - p[0], held[1] - p[1]) > 1) stepTo(pen, view, p, held, "w-vsj", "The part of the move that VSJ keeps: " + says[1]);
    return { held: held, out: mix(from, to, 0.5), gone: gone };
  }
  /* The two subspaces that a move is split into, as bands through the solution:
     ker F in the colour of the part that goes back to the prediction space, and
     range F' in the colour of the part that goes to the requirement space. The arrows
     leave arrows[0], the push for arrows[1] and the part kept for arrows[2]. */
  function subspaces(pen, v, m, state, arrows) {
    var metric = state.metric === "identity" ? "" : "M^{-1}\\,", at = BOX[1], names = [];
    [[m.ker, "w-ker-of", "\\ker F", "\\(\\ker F\\), the moves that change none of the " + m.held + " tight rows. The part along it goes back to a)."],
      [m.range, "w-range", metric + "\\mathrm{range}\\,F^\\top", "\\(" + metric + "\\mathrm{range}\\,F^\\top\\), the moves that push against the constraints. F shows in c) what the part along it would do."]].forEach(function (band) {
      var d = (v.mid.deep ? v.mid.on : v.pair).map(function (i) { return band[0][i]; }), long = Math.sqrt(dot(d, d));
      if (long < 1e-3 * Math.sqrt(dot(m.whole, m.whole)) && long < 0.02 * size(m.asked)) return;
      if (v.mid.deep) return v.mid.through([scaled(d, 1 / long)], band[1], band[2], band[3]);
      var u = [d[0] / long, -d[1] / long], ends = within([v.q[0] - 900 * u[0], v.q[1] - 900 * u[1]], [v.q[0] + 900 * u[0], v.q[1] + 900 * u[1]], [at[0], at[0] + at[2], at[1], at[1] + at[3]]);
      if (!ends) return;
      pen.tip(v.mid.view.line(ends[0][0], ends[0][1], ends[1][0], ends[1][1], band[1] + " w-along"), band[3]);
      // the name on the side and at the place of the band with the most room: clear of the corners, their names, the arrows and the other name
      var crowd = [v.q].concat(names), spots = [], push = minus(arrows[1], arrows[0]), size_ = Math.hypot(push[0], push[1]) || 1;
      // the name of the push stands on one side of it
      [-17, 17].forEach(function (d) { crowd.push([arrows[0][0] + 0.62 * push[0] - (d * push[1]) / size_, arrows[0][1] + 0.62 * push[1] + (d * push[0]) / size_]); });
      [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(function (e) { var q = v.mid.px(e); crowd.push(q, [q[0] + (e[0] ? 21 : -21), q[1] + (e[1] ? -13 : 13)]); });
      [arrows[1], arrows[2]].forEach(function (tip) { [0.25, 0.5, 0.75, 1].forEach(function (t) { crowd.push(mix(arrows[0], tip, t)); }); });
      for (var t = 0.06; t < 1; t += 0.11) [-1, 1].forEach(function (side) {
        var e = mix(ends[0], ends[1], t), far = 12 + 22 * Math.abs(u[1]);
        spots.push([Math.max(at[0] + 28, Math.min(at[0] + at[2] - 28, e[0] - side * u[1] * far)), Math.max(at[1] + 13, Math.min(at[1] + at[3] - 6, e[1] + side * u[0] * far + 4))]);
      });
      function room(p) { return crowd.reduce(function (least, q) { return Math.min(least, Math.hypot((p[0] - q[0]) / 1.8, p[1] - 4 - q[1])); }, 40); }
      var spot = spots.reduce(function (best, p) { return room(p) > room(best) ? p : best; });
      names.push(spot);
      v.mid.view.text(spot[0], spot[1], "\\(" + band[2] + "\\)", "w-note " + band[1] + "-name", "middle");
    });
  }
  // whether a point of the decision space is in view
  function inMiddle(v, p) { return holds(v.mid.hold || BOX[1], p); }
  function legend(pen, asked) {
    [["w-ask", asked, 54], ["w-vsj", "kept by VSJ", 200], ["w-out w-dots", "taken out by VSJ", 318], ["w-ker-of w-along", "\\(\\ker F\\), goes to a)", 466], ["w-range w-along", "\\(\\mathrm{range}\\,F^\\top\\), goes to c)", 610]].forEach(function (entry, i) {
      if (!i) broad(pen, [entry[2], 332], [entry[2] + 24, 332]);
      else if (i > 2) pen.line(entry[2], 332, entry[2] + 22, 332, entry[0]);
      else pen.arrow(entry[2], 332, entry[2] + 22, 332, entry[0]);
      pen.text(entry[2] + (i > 2 ? 32 : 28), 336, entry[1], "w-note");
    });
  }
  // a white arrow with a dark rim from p to q
  function broad(view, p, q) {
    var d = [q[0] - p[0], q[1] - p[1]], long = size(d), u = scaled(d, 1 / long), n = [-u[1], u[0]], head = Math.min(13, 0.6 * long);
    function at(along, across) { return [p[0] + u[0] * along + n[0] * across, p[1] + u[1] * along + n[1] * across]; }
    return view.polygon([at(0, -2.3), at(long - head, -2.3), at(long - head, -6), at(long, 0), at(long - head, 6), at(long - head, 2.3), at(0, 2.3)], "w-ask");
  }
  // the directions that the third coordinate is to hold apart
  function taken(m) { return [m.ker, m.range]; }

  /* The backward pass of a state, on all coordinates, with what the drawing
     takes of it on the two axes. */
  function backward(state) {
    var it = instance(state), pair = axes(state), cut = plane(it, pair), s = solution(state), least = curved(state) ? 0 : 0.1 * cut.most, tau = strength(state, it), rows = weighing(state, s);
    function on(v) { return [v[pair[0]], v[pair[1]]]; }
    function inverses(kind) { return s.map(function (x, i) { return inverse(kind, x, i === pair[1] ? 1 : 0, state.rule, tau, least); }); }
    var N = inverses(state.metric), P = state.prior === "identity" ? filled(s.length, -1) : state.prior === "inverse" ? scaled(N, -1) : state.prior === "half" ? scaled(N, -0.5) : state.prior === "hessian" ? scaled(inverses("hessian"), -1) : s.map(function (x) { return -1 / RULES[state.prior].d2(Math.max(0, x), Math.max(0, 1 - x)); });
    var g = gradient(state, s, pair), asked = scaled(g, -1), rule = surrogate(N, P, rows.rows, rows.bounds);
    // ker F: of the rows at their bound alone, or from inside of those that the solve holds there
    var held = rows.rows.filter(function (r) { return met(r[2], s) || weight(r[1]) > 0.5; }), across = surrogate(N, P, held.map(function (r) { return [r[0], Infinity]; }), zeros(s.length));
    var stays = rule.move(asked), back = scaled(rule.back(g), -it.sense), free = scaled(g, 1).map(function (x, i) { return -it.sense * P[i] * x; });
    /* A direction of ker F, the one nearest to the part that stays, and one of
       M^-1 range F', that of the part that goes: M (asked - stays) = F' G F stays. */
    var ker = across.move(stays), lost = minus(asked, stays), range = dot(lost, lost) > 1e-9 * dot(asked, asked) ? lost : minus(asked, across.move(asked));
    return {
      s: s, whole: asked, stays: stays, back: back, rows: rows.rows, held: held.length, bounds: rows.bounds, N: N, P: P, N2: on(N), P2: on(P),
      // the column of J for z_a: how the decision moves with it
      column: function (a) { var e = zeros(s.length); e[a] = it.sense * P[a]; return rule.move(e); },
      asked: on(asked), kept: on(stays), ker: ker, range: range, returned: on(back), alone: on(free),
      block: pair.map(function (_, i) {
        // the row of z_i: J' applied to each unit vector of s gives its column
        return pair.map(function (b) {
          var e = zeros(s.length);
          e[b] = 1;
          return it.sense * rule.back(e)[pair[i]];
        });
      }),
    };
  }

  // ---- the rules that solve a second time

  var TWICE = {
    spo: { label: "SPO+", second: "\\(2z - c\\)", says: "The second solve of SPO+: the true z, c, mirrored at the predicted one, \\(2z - c\\)", ends: ["\\(s^\\star(2z - c)\\)", "\\(s^\\star(c)\\)"], tex: "g = s^\\star(c) - s^\\star(2z - c)" },
    blackbox: { label: "Blackbox", second: "\\(z'\\)", says: "The second solve of Blackbox: z moved by \\(\\beta\\) times the gradient of the loss", ends: ["\\(s^\\star(z)\\)", "\\(s^\\star(z')\\)"], tex: "g = s^\\star(z') - s^\\star(z)" },
  };
  // how far Blackbox moves z at first, per benchmark
  var BETA = { tsp: 0.5, fknap: 0.5, bknap: 1, sport: 0.5, tport: 0.5, match: 0.1 };
  function reachOf(state) { return Number((BETA[state.problem] * Math.pow(10, state.beta)).toPrecision(2)); }

  /* The second point of a rule and the two solutions it compares; its move goes
     from one to the other. SPO+ doubles the move and Blackbox divides it by
     beta, which only scales the step. */
  function twin(state) {
    var it = instance(state), beta = reachOf(state), key = it.key + state.twice + (state.twice === "spo" ? "" : beta);
    if (it.twin && it.twin.key === key) return it.twin;
    var s = it.solve(it.z), out = { key: key };
    if (state.twice === "spo") {
      out.at = it.z.map(function (v, i) { return 2 * v - it.truth[i]; });
      out.from = it.solve(out.at);
      out.to = it.solve(it.truth);
    } else {
      var g = gradient(Object.assign({}, state, { twice: null, push: {} }), s, []);
      out.at = it.z.map(function (v, i) { return v + beta * it.sense * g[i]; });
      out.from = s;
      out.to = it.solve(out.at);
    }
    out.moved = out.to.filter(function (v, i) { return Math.abs(v - out.from[i]) > 1e-6; }).length;
    return (it.twin = out);
  }
  /* The state that the drawing uses: without the regulariser, as both rules
     solve the problem as it is, and with the second point in view. */
  function twiceOf(state) {
    var out = Object.assign({}, state, { rule: "none", metric: "identity", prior: "identity", push: {} }), it = instance(out), pair = axes(out), at = twin(out).at;
    if (state.zoom[0] === 1 && !moved(out, 0)) [1, 0.7, 0.5, 0.35, 0.25, 0.15].some(function (zoom) {
      out.zoom = [zoom, state.zoom[1], state.zoom[2]];
      var w = plane(it, pair, zoom).window, rim = 0.05 * (w[1] - w[0]), p = pair.map(function (i) { return at[i]; });
      return p[0] > w[0] + rim && p[0] < w[1] - rim && p[1] > w[2] + rim && p[1] < w[3] - rim;
    });
    return out;
  }

  function twicePanel(parent, set) {
    parent.classList.add("widget-program", "widget-return");
    var left = make("div", "widget-box", parent), head = headed(left, "d"), grid = make("div", "widget-moves", left);
    way(parent, "M48 10C30 14 24 34 9 39", "M1 41L11 43.5L8.5 34.5Z");
    var middle = make("div", "widget-box widget-rule", parent), top = make("div", "widget-sub widget-pick", middle);
    top.setAttribute("data-part", "e)");
    var picks = Object.keys(TWICE).map(function (key) {
      var b = make("button", "widget-button", top, TWICE[key].label);
      b.type = "button";
      b.addEventListener("click", function () { set({ twice: key }); });
      return { key: key, button: b };
    });
    var lines = [0, 1, 2, 3].map(function () { return filler(make("div", "", middle)); });
    way(parent, "M46 40C28 40 18 14 0 10");
    var asks = pairBox(parent, "f");
    make("span", "", grid);
    var heads = [0, 1].map(function () { return filler(make("div", "widget-name", grid)); });
    make("span", "", grid);
    [0, 1].forEach(function () {
      var ends = make("div", "widget-sides", grid);
      make("span", "", ends, "lowers");
      make("span", "", ends, "raises");
    });
    var rows = ["var(--fig-prior)", "var(--fig-vsj)"].map(function (tone) {
      var name = make("span", "", grid), tracks = [0, 1].map(function () { return track(grid); });
      name.style.color = tone;
      tracks.forEach(function (t) { t.firstChild.style.background = tone; });
      return { name: name, tracks: tracks };
    });
    return function (given) {
      var state = twiceOf(given), it = instance(state), pair = axes(state), names = pair.map(function (a) { return it.name(a); }), noun = BENCH[state.problem].what, rule = TWICE[state.twice], t = twin(state), m = backward(state), full = Math.max(size(m.alone), 1e-9);
      picks.forEach(function (p) { p.button.classList.toggle("on", p.key === state.twice); });
      head("\\(-\\partial L / \\partial z\\)\u2002one step on the " + noun, "The bars show two of the " + it.z.length + " coordinates.");
      heads.forEach(function (h, k) { h("\\(" + coordinate(it, "z", pair[k]) + "\\)", names[k]); });
      [m.alone, m.returned].forEach(function (step, i) {
        rows[i].name.textContent = rule.label + (i ? " with VSJ" : " alone");
        [0, 1].forEach(function (k) {
          var part = step[k] / full;
          fillBar(rows[i].tracks[k], part, true);
          Widget.tip(rows[i].tracks[k], rows[i].name.textContent + (Math.abs(part) < 0.01 ? " leaves" : part > 0 ? " raises" : " lowers") + " the " + noun + " of " + names[k] + ": \\(-\\partial L / \\partial " + coordinate(it, "z", pair[k]) + " = " + tidy([step[k]])[0] + "\\)");
        });
      });
      var dear = it.sense < 0 ? "-" : "+", beta = reachOf(state);
      lines[0]("\\(" + rule.tex + "\\)" + (state.twice === "spo" ? "" : ", \\(\\ z' = z " + dear + " \\beta\\, \\partial L / \\partial s^\\star\\)"), state.twice === "spo" ? "c is the true z. SPO+ doubles this difference, which only scales the step." : "With \\(\\beta = " + beta + "\\). Blackbox divides this difference by \\(\\beta\\), which only scales the step. Direct loss minimisation takes the same difference.");
      lines[1]("\\(g^\\star = (M + F^\\top \\Gamma F)^{-1} M g\\)", "The correction of VSJ, Eq. (2): the closest step to g that respects the constraints, each as strictly as its weight says.");
      lines[2]("\\(M = I\\)", "The metric: every step counts the same.");
      lines[3](state.weighting === "same" ? "\\(w = " + Number(state.w.toFixed(2)) + "\\) on every tight row" : "\\(w_k = \\lambda_k / (\\lambda_k + r_k + \\mu),\\) \\(\\mu = " + Number(Math.pow(10, state.mu).toPrecision(2)) + "\\)", "The weights, from the solve at z");
      asks.head("\\(g\\)\u2002" + (t.moved ? "the difference" : "both solves agree"), t.moved ? "The two solutions differ in " + t.moved + " of the " + it.z.length + " coordinates." : "The second solve returns the same decision, so " + rule.label + " has nothing to send back.");
      pair.forEach(function (i, k) {
        asks.rows[k].name("\\(g_{" + coordinate(it, "s", i).replace(/^s_\{?|\}$/g, "") + "}\\)", it.name(i));
        fillBar(asks.rows[k].bar, m.asked[k] / (Math.max(Math.abs(m.asked[0]), Math.abs(m.asked[1])) || 1), true);
        asks.rows[k].said.textContent = round(m.asked[k], 3);
      });
    };
  }

  var SECOND = {
    size: [1040, 344],
    label: "The backward pass of a rule that solves twice: the second point in the prediction space, the move between the two solutions, the part of it that VSJ keeps, and what the rest would do to the constraints",
    state: Object.assign({ twice: "spo", beta: 0, w: 0.5, weighting: "adaptive", mu: -2, zoom: [1, 1, 1], moved: {}, solid: false, deep: false, look: [20, 30] }, START),
    shares: SHARED,
    more: { label: "tweak \\(w\\) and \\(\\beta\\)", tip: "How strictly VSJ keeps the constraints, and how far Blackbox moves z." },
    choices: [RULE.choices[2]],
    sliders: [Object.assign({}, RULE.sliders[0], { ends: ["0: g alone", "1: strict"] }), RULE.sliders[1]].concat([{ key: "beta", label: "\\(\\beta\\) of Blackbox", tip: "How far the second point lies from z, against its first value.", min: -1, max: 1, step: 0.1, show: function (v) { return "\u00d7 " + Number(Math.pow(10, v).toPrecision(2)); }, when: function (state) { return state.twice === "blackbox"; } }]),
    parts: PARTS,
    acts: ZOOMS,
    numbers: twicePanel,
    drag: function (name, x, y, state, from) {
      var now = twiceOf(state);
      if (name === "pan1" && state.deep) from.parts = from.parts || taken(backward(now));
      return dragged(name, x, y, now, Object.assign(from, { state: twiceOf(from.state) }), "identity");
    },

    draw: function (pen, given) {
      var state = twiceOf(given), m = backward(state), t = twin(state), rule = TWICE[state.twice], v = spaces(pen, state, "identity", taken(m)), it = v.it, a = v.pair[0], b = v.pair[1];
      function on(s) { return [s[a], s[b]]; }
      function place(s) { return v.mid.deep ? v.mid.spot(s) : v.mid.px(on(s)); }
      function said(d) { return "\\(" + couple(d, [0, 1]) + "\\)"; }

      // the prediction space: the second point, and the step with VSJ and without
      var second = v.left.px(on(t.at)), truth = v.left.px(v.cut.truth), start = state.twice === "spo" ? truth : v.p;
      v.left.view.line(start[0], start[1], second[0], second[1], "w-mirror");
      v.left.view.circle(second[0], second[1], 4, "w-second");
      v.left.view.text(second[0] + 8, second[1] + (state.twice !== "spo" || second[1] < BOX[0][1] + 20 ? 15 : -6), rule.second, "w-note w-dark");
      if (state.twice === "spo") v.left.view.text(truth[0] + 41, truth[1] - 5, "\\(= c\\)", "w-note w-dark");
      pen.tip(v.left.view.circle(second[0], second[1], 9, "w-touch"), rule.says + ": " + both(it, v.pair, "z", on(t.at)));
      var full = size(m.alone), home = null;
      [[m.alone, "var(--fig-prior)", " alone"], [m.returned, "", " with VSJ"]].forEach(function (r) {
        var k = 58 / full / v.left.scale[0], to = v.left.px([v.z[0] + r[0][0] * k, v.z[1] + r[0][1] * k]);
        if (Math.hypot(to[0] - v.p[0], to[1] - v.p[1]) < 1) return;
        if (!r[1]) home = to;
        stepTo(pen, v.left.view, v.p, to, "w-vsj", "What " + rule.label + r[2] + " returns to z, \\(-\\partial L / \\partial z\\): " + said(r[0]), r[1]);
      });

      // the decision space: from one solution to the other, at the scale of the axes
      var p = place(t.from), tip = place(t.to), held = place(t.from.map(function (x, i) { return x + m.stays[i]; }));
      subspaces(pen, v, m, state, [p, tip, held]);
      var parts = splitMove(pen, v, p, tip, held, { name: "\\(g\\)", says: "From " + rule.ends[0] + " to " + rule.ends[1] }, [said(m.asked), said(m.kept), said(minus(m.asked, m.kept))]);

      // the requirement space: the difference keeps the equalities, and VSJ takes out the rest
      var lost = minus(m.whole, m.stays), push = v.rows.map(function (r) { return along(r.gradient(v.s), lost); }), whole = v.rows.map(function (r) { return along(r.gradient(v.s), m.whole); });
      var far = push.map(function (x, i) { return x * v.right.scale[i]; }), e = Math.min(1, 90 / size(far)), end = [v.r[0] + far[0] * e, v.r[1] - far[1] * e], still = v.rows.every(function (r, i) { return Math.abs(whole[i]) < 1e-6 * (isFinite(r.high) ? r.high : 1); });
      if (parts.gone && size(far) * e > 4) {
        stepTo(pen, v.right.view, v.r, end, "w-out", "What the part that VSJ takes out would do to the two rows: " + v.rows.map(function (r, i) { return r.label + " " + tidy(push)[i]; }).join(", "));
        if (inMiddle(v, parts.out) && v.seen[2]) arc(pen, parts.out, end, "\\(F\\)", "w-out", -46, 699, "F shows what this part does to the constraints.");
      } else if (still && t.moved && v.seen[2]) {
        v.right.view.text(v.r[0] - 8, v.r[1] + 18, "\\(F g = 0\\)", "w-note w-ker-text", "end");
        pen.tip(v.right.view.rect(v.r[0] - 58, v.r[1] + 5, 54, 18, "w-touch"), "Both solutions satisfy these two rows, so their difference does not change them.");
      }

      var solved = state.twice === "spo" ? p : tip;
      if (holds(BOX[0], second) && inMiddle(v, solved)) arc(pen, second, solved, "solver", "w-ink", -40, 344, "The second solve");
      if (v.seen[0] && home && inMiddle(v, parts.held)) arc(pen, parts.held, home, "\\(g^\\star\\)", "w-vsj", 46, 340, "The kept part is the step that returns to z.");
      points(pen, v);
      legend(pen, "the difference \\(g\\)");
    },
  };
  Widget.register("vsj.twice", SECOND);
})();
