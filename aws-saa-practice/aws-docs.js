'use strict';
(() => {
 const root='https://docs.aws.amazon.com/';
 const entries=[
 ['roles','secure','Cross-account roles','IAM/latest/UserGuide/tutorial_cross-account-with-roles.html','Separate the trust policy (who can assume the role) from the permissions policy (what the role can do).','1,6,57'],
 ['policies','secure','Policy evaluation','IAM/latest/UserGuide/reference_policies_evaluation-logic.html','Check for an explicit deny before weighing any allows. Also ask whether the scenario is cross-account.','2,3,7,27,28,29'],
 ['public','secure','S3 Block Public Access','AmazonS3/latest/userguide/access-control-block-public-access.html','Separate accidental public grants from intended access granted to a named principal. Check the most restrictive applicable settings.','45,51'],
 ['endpoints','secure','S3 gateway endpoints','vpc/latest/privatelink/vpc-endpoints-s3.html','Trace the traffic path first. A same-Region S3 gateway endpoint uses VPC route tables; it does not need a NAT gateway.','10','31'],
 ['queue','resilient','SQS queue types','AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-queue-types.html','If ordering is required only per account, use a separate FIFO message group per account rather than one group for all traffic.','1,2,3,9,49','35'],
 ['visibility','resilient','SQS visibility timeout','AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html','Distinguish the visibility timeout from message retention. Compare processing time with the time a received message is hidden.','4'],
 ['rds','resilient','RDS availability and read scaling','AmazonRDS/latest/gettingstartedguide/scaling-ha.html','Decide whether the problem is failover or too many reads. A classic Multi-AZ DB instance standby does not serve reads; a read replica can.','15,27,51'],
 ['dr','resilient','Disaster recovery strategies','wellarchitected/latest/framework/rel_planning_for_recovery_disaster_recovery.html','Identify acceptable data loss (RPO) and downtime (RTO) before choosing backup and restore, pilot light, warm standby, or active/active.','29,30,37,43'],
 ['cache','performance','CloudFront cache policies','AmazonCloudFront/latest/DeveloperGuide/controlling-the-cache-key.html','Include request values in the cache key only if they change the response. Ask separately how long the response can stay fresh.','13','33,40'],
 ['partition','performance','DynamoDB partition design','amazondynamodb/latest/developerguide/bp-partition-key-design.html','Check for concentrated traffic on a small number of partition keys before adding capacity across the whole table.','27'],
 ['ebs','performance','EBS volume types','ebs/latest/userguide/ebs-volume-types.html','Look for random IOPS versus sequential throughput. Then check latency, size, and the instance’s EBS limits.','2,3,4,23'],
 ['lifecycle','cost','S3 Lifecycle','AmazonS3/latest/userguide/object-lifecycle-mgmt.html','Distinguish when to move objects from when to delete them. Check minimum storage duration, transition costs and retrieval needs.','1,4,5,8'],
 ['spot','cost','EC2 Spot Instances','AWSEC2/latest/UserGuide/using-spot-instances.html','If the workload can checkpoint and retry after an interruption, consider Spot. Keep non-interruptible capacity on a suitable alternative.','13','13,15,16'],
 ['savings','cost','Savings Plans types','savingsplans/latest/userguide/plan-types.html','Cover a measured, steady baseline with a commitment. Compare the coverage flexibility of Compute and EC2 Instance Savings Plans.','14']
 ];
 // IDs are explicit, so links are not inferred from distractor keywords.
 const number={secure:1,resilient:2,performance:3,cost:4};
 const overrides={endpoints:[1,4],queue:[2,4],cache:[2,4],spot:[3,4]};
 const topics=entries.map(([id,domain,title,path,tip,primary,secondary])=>{
   const groups=overrides[id]||[number[domain]];
   const related=[primary,secondary].flatMap((v,i)=>v?v.split(',').map(n=>'d'+groups[i]+'-'+n.padStart(2,'0')):[]);
   return {id,domain,title,url:root+path,tip,related};
 });
 const map=Object.fromEntries(topics.map(t=>[t.id,t]));
 const make=(id,topic,prompt,choices,why,domain=map[topic].domain)=>({
   id:'aws-'+id, domain, topic:map[topic].title, doc:topic, prompt, choices, answers:[0], why, source:'aws-docs'
 });
 const questions=[
 make('roles','roles','A reporting team signs in through its central AWS account. It needs temporary access to describe EC2 instances in an audit account. The audit account already has a narrowly scoped role, but the team receives AccessDenied attempting to assume it. Which configuration completes the cross-account setup?',[
 'Allow the team’s identity to call sts:AssumeRole on the role, and have the audit role’s trust policy allow that principal.',
 'Grant ec2:DescribeInstances directly to the team in the central account, with no change to the audit role.',
 'Attach an S3 bucket policy in the audit account that names the team.',
 'Add ec2:DescribeInstances to the audit role’s trust policy without granting sts:AssumeRole.'],
 'Calling AssumeRole is a separate authorization step. The destination role must trust the caller, and the caller needs permission to assume it. The assumed role’s permissions govern the EC2 call.'),
 make('deny','policies','A role can read reports in S3. One applicable policy explicitly denies s3:GetObject for the restricted prefix; the bucket policy explicitly allows the same role to read that prefix. Which outcome should an architect expect?',[
 'The request is denied because the explicit deny overrides the allow.',
 'The request is allowed because a bucket policy overrides an identity policy.',
 'The request is allowed because the resource ARN in the allow is more specific.',
 'S3 retries the request using the bucket owner’s permissions.'],
 'An applicable explicit deny wins even when another policy allows the request. Evaluate whether each statement applies to the exact principal, action and resource.'),
 make('public','public','A team accidentally publishes S3 objects through public ACLs. A separate application still needs normal IAM-authorized access. Which preventive control should the team configure as a guardrail?',[
 'Enable S3 Block Public Access at the account level.',
 'Enable default server-side encryption and leave the existing access settings in place.',
 'Enable S3 Versioning and delete the current version of each object.',
 'Require authenticated requests to use Requester Pays.'],
 'Block Public Access is built to prevent access via public grants. Encryption and versioning do not, by themselves, prevent public authorization.'),
 make('visibility','visibility','An SQS worker receives an item and usually processes it in 90 seconds. The queue visibility timeout is 30 seconds. Another worker sometimes sees the same item while the first is still running. Which change addresses this symptom directly?',[
 'Use a visibility timeout longer than normal processing, and extend it when long-running work needs more time.',
 'Increase message retention to the maximum.',
 'Reduce the worker’s long-polling wait time.',
 'Set the dead-letter queue’s retention to 90 seconds.'],
 'Once visibility expires, an undeleted message can be delivered again. Retention only determines how long the queue can retain the message. Design the consumer to tolerate duplicates too.'),
 make('fifo','queue','Payments from the same shop must be processed in send order. Payments from different shops should be processed in parallel. All payments enter the same queue. Which approach meets both requirements?',[
 'Use a FIFO queue and set the message group ID to the shop ID.',
 'Use a FIFO queue with one message group ID for every shop.',
 'Use a standard queue and rely on its receive order.',
 'Use one distinct FIFO message group ID per payment.'],
 'FIFO order is scoped to a message group. One group per shop gives ordered processing within that shop without serializing payments across all shops.'),
 make('rds','rds','A PostgreSQL app already uses a classic RDS Multi-AZ DB instance with one standby. Heavier reporting queries now slow the primary. The reporters can tolerate slightly stale results. What should change without removing the existing failover protection?',[
 'Add an RDS read replica and direct reporting queries to its endpoint.',
 'Direct reporting queries to the existing Multi-AZ standby.',
 'Send reporting queries to the primary’s failover endpoint during business hours.',
 'Replace Multi-AZ with frequent backups and run reporting on the primary.'],
 'The classic Multi-AZ standby is for availability and does not take read traffic. A read replica has its own endpoint and can serve reporting queries; asynchronous replication can introduce lag.'),
 make('cache','cache','An image service returns identical bytes for a given path and width. Requests also carry a different analytics query parameter for every visitor. CloudFront sees repeated requests at the same width but very few cache hits. What should the cache key include?',[
 'The path and width, but not the analytics parameter.',
 'The path and analytics parameter, but not the width.',
 'Only the path, because width is a query parameter.',
 'The path and every query parameter, even if the origin ignores them.'],
 'Keep the parameter that changes the response and omit the one that only identifies a visit. Omitting width could serve the wrong image size; including a unique ID fragments the cache.'),
 make('partition','partition','A national event app writes every ticket scan with today’s date as its DynamoDB partition key and an event ID as the sort key. The table throttles despite light activity on older dates. The application can query multiple shards when needed. What targets the read/write distribution problem?',[
 'Append a shard suffix to the date in the partition key and distribute current scans over the shards.',
 'Change the sort key format but keep all of today’s writes under the same partition key.',
 'Add a replica Region while keeping the same key layout.',
 'Enable TTL on old items without changing the partition key.'],
 'Writes concentrated on one partition-key value can form a hot partition. Sharding the date distributes the activity. Date-wide queries now need to read and combine results from the shards.'),
 make('ebs','ebs','A log-processing application on EC2 writes long sequential files to an EBS data volume and reads them in large batches. The measured requirement is sustained sequential throughput, not high random IOPS. Which lower-cost EBS volume is designed for this access pattern?',[
 'Throughput Optimized HDD (st1).','Provisioned IOPS SSD (io2).','Cold HDD (sc1), sized only for archival reads.','The EC2 instance’s root EBS volume with default settings.'],
 'st1 is designed for frequently accessed sequential throughput workloads. io2 targets demanding IOPS and latency needs, while sc1 targets less frequently accessed data.'),
 make('endpoint','endpoints','Private EC2 instances send large amounts of data to an S3 bucket in the same AWS Region. The app runs entirely in the VPC. The team wants to stop incurring NAT processing charges on these requests with no new hourly endpoint charge. What should it do?',[
 'Create an S3 gateway endpoint and associate it with the private subnet route tables.',
 'Create a second NAT gateway just for S3.',
 'Create an S3 interface endpoint in every Availability Zone.',
 'Give each instance a public IPv4 address and use the public internet.'],
 'An S3 gateway endpoint adds a route for S3 and has no additional endpoint charge. It does not require NAT. Interface endpoints support other connectivity cases but have endpoint charges.','cost'),
 make('lifecycle','lifecycle','A versioning-disabled S3 bucket stores operational logs. Logs must stay online at first, can be archived after 90 days, and must be deleted after 365 days. Which solution minimizes operational effort?',[
 'Create a lifecycle rule with an archive-class transition at day 90 and expiration at day 365.',
 'Set a 365-day expiration without a transition.',
 'Add S3 Object Lock to keep all objects in S3 Standard for one year.',
 'Create an archive transition at day 90 but configure no expiration.'],
 'Transition and expiration are distinct lifecycle actions. Use both to match the archive and deletion requirements, and confirm that the chosen archive class fits retrieval needs and minimum-duration charges.'),
 make('savings','savings','A team has a steady hourly compute baseline. It expects to move some workloads from EC2 to Fargate and others to a different EC2 family and Region. It wants a usage commitment covering that baseline. Which option fits?',[
 'Compute Savings Plans.','EC2 Instance Savings Plans for the current family and Region.','EC2 Spot Instances for the entire baseline regardless of interruption tolerance.','An On-Demand Capacity Reservation as the only cost-discount mechanism.'],
 'Compute Savings Plans can cover eligible EC2, Fargate, and Lambda usage and are flexible across EC2 families and Regions. EC2 Instance Savings Plans are tied to an instance family and Region.')
 ];
 window.AWS_DOCS={topics,questions};
})();
