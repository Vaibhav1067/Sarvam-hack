#!/bin/bash
FF=./node_modules/ffmpeg-static/ffmpeg.exe; ls pieces/*.mp4 | grep -v part | sort | sed "s/.*/file '&'/" > list.txt
$FF -y -v error -f concat -safe 0 -i list.txt -i mix.wav -map 0:v -map 1:a -c:v h264_nvenc -preset p7 -rc vbr -cq ${2:-21} -b:v 0 -maxrate 30M -bufsize 60M -spatial-aq 1 -pix_fmt yuv420p -c:a aac -b:a 256k -movflags +faststart -shortest $1
$FF -i $1 2>&1 | grep -E "Duration|Stream"; ls -la $1 | awk '{print $5/1e6 " MB"}'
