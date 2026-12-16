
ARG NODE_VERSION='24.14.0'
ARG CHROME_VERSION='149.0.7827.114-1'

FROM cypress/factory:8.1.0

WORKDIR /

# Install jq for version parsing
RUN apt-get update && apt-get install -y jq curl

# Change the working directory to /front
WORKDIR /front

ADD front/package.json front/package-lock.json ./
ADD front/internals internals

# Install dependencies
RUN npm install

ADD front/. .

# The survey logic operators, shared with the back end (utils/formLogic/operators.ts)
ADD back/lib/form_logic/operators.json /back/lib/form_logic/operators.json

# Define the command to start your application
CMD ["npm", "start"]
