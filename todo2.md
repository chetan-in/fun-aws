1. write a cron job for appending this files data to the AWS S3 bucket every 5 minutes.
2. each S3 upload should be uniquely identified by a ec2 instance id, date and time in the format of {instance-id}-{date-time}.
3. after successfully append data in s3, delete the local file.
4. each append should be stored in different folder in s3 in format  bucket/{year/month}/file.json.
5. if the month or year change create a new folder with year and month in the format of {year/month} in S3 and append the data to the file in that folder. do not delete previous month's data.