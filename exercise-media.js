'use strict';
// Catalog covers are separate from the frames used for movement demonstrations.
const exerciseCoverIds = new Set([
  9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23,
  24, 25, 26, 27, 28, 30, 32, 33, 34, 36, 38, 39, 40, 43, 47,
  48, 49, 50, 51, 52, 53, 57, 59, 62, 63, 65, 66, 67, 68, 71,
  76, 78, 80, 82, 83, 87, 108, 112, 117, 144, 145, 147, 149, 151, 158,
  170, 256, 258, 259, 260, 268, 269, 270, 276, 277, 278, 280, 281, 283, 284,
  285, 286, 287, 288, 289, 294, 295
]);
const bandMovementIds=new Set([
  25, 138, 139, 140, 141, 142, 143, 144, 145, 146, 147, 148, 149, 150, 151, 152, 153, 155, 156, 157, 160, 161, 164, 165, 166,
  168, 172, 179, 181, 182, 183, 188, 190, 191, 192, 195, 196, 198, 199, 201, 224, 225, 231, 233, 234, 291, 292, 293
]);
const generatedExercisePhotos = new Set([
  29,31,35,37,41,42,44,45,46,54,55,56,58,60,61,64,69,70,
  72,73,74,75,77,79,81,84,85,86,88,89,90,91,92,93,94,95,
  96,97,98,99,100,101,102,103,104,105,106,107,109,110,111,113,114,115,
  116,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,
  135,136,137,138,139,140,141,142,143,146,148,150,152,153,154,155,156,157,
  159,160,161,162,163,164,165,166,167,168,169,171,172,173,174,175,176,177,
  178,179,180,181,182,183,184,185,186,187,188,189,190,191,192,193,194,195,
  196,197,198,199,200,201,202,203,204,205,206,207,208,209,210,211,212,213,
  214,215,216,217,218,219,220,221,222,223,224,225,226,227,228,229,230,231,
  232,233,234,235,236,237,238,239,240,241,242,243,244,245,246,247,248,249,
  250,251,252,253,254,255,257,261,262,263,264,265,266,267,271,272,273,274,
  275,279,282,290,291,292,293,296
]);
const photographedMovementIds = new Set([
  0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 26,
  37, 41, 54, 70, 167, 257, 261, 279
]);
const photographedHoldIds = new Set([264, 271]);
// Demonstration photos from Free Exercise DB (Unlicense).
const openExerciseMedia = {
  "27": {
    "source": "Seated_Triceps_Press",
    "end": true
  },
  "28": {
    "source": "Dumbbell_Lunges",
    "end": true
  },
  "30": {
    "source": "Bent_Over_Two-Dumbbell_Row",
    "end": true
  },
  "32": {
    "source": "Seated_Dumbbell_Curl",
    "end": true
  },
  "33": {
    "source": "Dumbbell_Squat",
    "end": true
  },
  "34": {
    "source": "Arnold_Dumbbell_Press",
    "end": true
  },
  "36": {
    "source": "Incline_Dumbbell_Curl",
    "end": true
  },
  "38": {
    "source": "Standing_Dumbbell_Upright_Row",
    "end": true
  },
  "39": {
    "source": "Standing_One-Arm_Dumbbell_Triceps_Extension",
    "end": true
  },
  "40": {
    "source": "Cross_Body_Hammer_Curl",
    "end": true
  },
  "43": {
    "source": "Incline_Dumbbell_Flyes",
    "end": true
  },
  "47": {
    "source": "Dumbbell_Floor_Press",
    "end": true
  },
  "48": {
    "source": "Dumbbell_Step_Ups",
    "end": true
  },
  "49": {
    "source": "Incline_Hammer_Curls",
    "end": true
  },
  "50": {
    "source": "Standing_Dumbbell_Press",
    "end": true
  },
  "51": {
    "source": "Dumbbell_Side_Bend",
    "end": true
  },
  "52": {
    "source": "Stiff-Legged_Dumbbell_Deadlift",
    "end": true
  },
  "53": {
    "source": "Dumbbell_Clean",
    "end": true
  },
  "57": {
    "source": "Side_Laterals_to_Front_Raise",
    "end": true
  },
  "59": {
    "source": "Zottman_Curl",
    "end": true
  },
  "62": {
    "source": "Palms-Up_Dumbbell_Wrist_Curl_Over_A_Bench",
    "end": true
  },
  "63": {
    "source": "Decline_Dumbbell_Bench_Press",
    "end": true
  },
  "65": {
    "source": "Iron_Cross",
    "end": true
  },
  "66": {
    "source": "Palms-Down_Dumbbell_Wrist_Curl_Over_A_Bench",
    "end": true
  },
  "67": {
    "source": "Standing_Dumbbell_Reverse_Curl",
    "end": true
  },
  "68": {
    "source": "Around_The_Worlds",
    "end": true
  },
  "71": {
    "source": "One_Arm_Dumbbell_Preacher_Curl",
    "end": true
  },
  "76": {
    "source": "Decline_Dumbbell_Flyes",
    "end": true
  },
  "78": {
    "source": "Dumbbell_Prone_Incline_Curl",
    "end": true
  },
  "80": {
    "source": "Standing_Dumbbell_Triceps_Extension",
    "end": true
  },
  "82": {
    "source": "Dumbbell_One-Arm_Shoulder_Press",
    "end": true
  },
  "83": {
    "source": "Tate_Press",
    "end": true
  },
  "87": {
    "source": "Two-Arm_Dumbbell_Preacher_Curl",
    "end": true
  },
  "108": {
    "source": "Bent-Arm_Dumbbell_Pullover",
    "end": true
  },
  "112": {
    "source": "Dumbbell_Seated_One-Leg_Calf_Raise",
    "end": true
  },
  "117": {
    "source": "Zottman_Preacher_Curl",
    "end": true
  },
  "144": {
    "source": "Back_Flyes_-_With_Bands",
    "end": true
  },
  "145": {
    "source": "Squats_-_With_Bands",
    "end": true
  },
  "147": {
    "source": "Lateral_Raise_-_With_Bands",
    "end": true
  },
  "149": {
    "source": "Upright_Row_-_With_Bands",
    "end": true
  },
  "151": {
    "source": "Shoulder_Press_-_With_Bands",
    "end": true
  },
  "158": {
    "source": "Band_Good_Morning",
    "end": true
  },
  "170": {
    "source": "Band_Hip_Adductions",
    "end": true
  },
  "256": {
    "source": "Freehand_Jump_Squat",
    "end": true
  },
  "258": {
    "source": "Knee_Tuck_Jump",
    "end": true
  },
  "259": {
    "source": "Bodyweight_Squat",
    "end": true
  },
  "260": {
    "source": "Push-Ups_-_Close_Triceps_Position",
    "end": true
  },
  "268": {
    "source": "Single_Leg_Glute_Bridge",
    "end": true
  },
  "269": {
    "source": "Glute_Kickback",
    "end": true
  },
  "270": {
    "source": "Superman",
    "end": true
  },
  "276": {
    "source": "Air_Bike",
    "end": true
  },
  "277": {
    "source": "Crunches",
    "end": true
  },
  "278": {
    "source": "Leg_Pull-In",
    "end": true
  },
  "280": {
    "source": "Plank",
    "end": true
  },
  "281": {
    "source": "Russian_Twist",
    "end": true
  },
  "283": {
    "source": "Scissor_Kick",
    "end": true
  },
  "284": {
    "source": "Sit-Up",
    "end": true
  },
  "285": {
    "source": "Flutter_Kicks",
    "end": true
  },
  "286": {
    "source": "Oblique_Crunches_-_On_The_Floor",
    "end": true
  },
  "287": {
    "source": "Reverse_Crunch",
    "end": true
  },
  "288": {
    "source": "Side_Bridge",
    "end": true
  },
  "289": {
    "source": "Jackknife_Sit-Up",
    "end": true
  },
  "294": {
    "source": "Incline_Push-Up",
    "end": true
  },
  "295": {
    "source": "Butt_Lift_Bridge",
    "end": true
  }
};
