1. What did you use AI for across the tasks? Answer per task, not in general.

# i used ai to scaffold the web app and the db schema

2. Which tools did you use? Include any spec-driven development or agent workflow framework, for example Superpowers,
   GSD, Spec Kit, OpenSpec or BMAD, and describe how the workflow actually ran for you. If you did not use one, tell us how
   you structured the work instead.

# I used Claude Sonnet 5.5 and GPT-6 for code generation and Git for version control. I didn't use any formal framework, I broke the work into smaller steps to tackle them efficiently.

3. Give one example where an AI suggestion improved your work. What did you prompt it with?

# I asked it to generete the code for the frontend, backend and db and put it one folder because I though this was a small webapp so why not put it in one folder. But it told me for easier navigation, testing and containerization later it would be better to put them in separeate folders. The prompt was something like " Generate the frontend, backend and db code of my notes app in one folder"

4. Give one example where AI output was wrong, incomplete or subtly unsafe, such as an over-broad permission, an open port
   or a deprecated resource, and how you caught it.

   # One dependency was missing in my package.json, caught it when I ran the app locally and installed the dependancy.

5. Name two decisions you made without AI, and why you trusted your own judgment there.

# I decided that im going to make a web app and also decided on the languanges and db I'll use

6. Point us at one part of your code, configuration or infrastructure you would struggle to defend, and tell us why.

# Explaining the react code if we were to go indepth
