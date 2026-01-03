//import {hasAutoParseableInput} from 'openai/lib/parser.mjs';
import {GoogleGenerativeAI } from "@google/generative-ai";
import readlineSync from 'readline-sync';
import {exec} from "child_process";
import {promisify} from "util";
import os from 'os';

const asyncExecute = promisify(exec);
const platform = os.platform();


const history = []

const ai = new GoogleGenerativeAI({ apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY });
  

async function executeCommand({command}){
    try{
    const {stdout, stderr} = await asyncExecute(command);
    //step by step command execute karani h mujhe...
    if(stderr){
        return `Error: ${stderr}`;
    }

    return `Success: ${stdout} || Task executed successfully`;

    }
    catch(error){

        return `Error: ${error}`;

    }
}

const executeCommandDeclaration = {
    name: 'executeCommand',
    description: "Execute a single terminal/shell command. A command can be created a folder, file, write on a file, edit the file or delete the file",
    parameters:{
        type:'OBJECT',
        properties: {
            command: {
                type: 'STRING',
                description: "It will be a single terminal command example: mkdir Calculator"
            },
        },
        required: ['command']
    }
}

const availableTools = {
    executeCommand
}
async function runAgent(userProblem){
    history.push({
        role:'user',
        parts:[{text:userProblem}]
    });


    while(true) { //kyuki function to kitni bar bhi bulane padh sakteh LLM ko

    const response = await ai.getGenerativeModel({
        model: "gemini-1.5-flash",
        contents: history,
        config:{
            //systemInstruction for normal question and tools for performing functions.....AI Agents
            systemInstruction: `You are an Website builder expert. You have to create frontend of the website by analysing the input of user. You have access of tool,
             which can run or execute any shell or terminal command.Current user operating system is ${platform}. Give command to the user according to its operating system.
             Now: What is your job??
             1.Analyse the user query to see what type of website they want to build
             2. Give them command one by one, step by step
             3. Use available tool executeCommand
             
             //Now you can give the command in following below:
             1.First create a folder ex: mkdir "Calculator"
             2. Inside the folder, create index.html ex: touch "Calculator/index.html"
             3. Then create style.css, same as above examples
             4. then create script.js
             5. Then write a code in html file
             
             You have to provide the terminal or shell command to user, they will directly execute it.`,
            tools: [{
                functionDeclaration: [executeCommandDeclaration]
            }],
        },
    });

    if(response.functionCalls && response.functionCalls.length > 0){
        //it will return an array means ak hi bar m do-teen function call karne padh jaye to....
        const {name, args} = response.functionCalls[0];
        
        //here no need to call diff diff functions...isi se sab ho jayega..
        const funCall = availableTools[name];
        const result = await funCall(args);
         
        //jo bhi function ko call kara uska result
        const functionResponsePart = {
            name:name,
            response:{
                result:result,
            },

        };

        //model
        history.push({
            role: 'model',
            parts:[
                {
                    functionCall: response.functionCalls[0],
                },
            ],
        });


        //result ka answer bhi push karo

        history.push({
            role:'user',
            parts:[
                {
                    functionResponsePart: functionResponsePart,

                },
            ],
        });

    }
    else{
        history.push({
            role:'model',
            parts: [{text: response.text}]
        })
        console.log(response.text); //final output
        break;
    }
}

}

async function main(){
    console.log("I am a cursor: Let's create a website..")
    const userProblem = readlineSync.question("Ask me anything -->");
    await runAgent(userProblem);
    await main();
}

main();