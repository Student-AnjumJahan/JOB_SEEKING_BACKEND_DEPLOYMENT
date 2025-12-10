import mongoose from "mongoose";


export const dbConnection = () => {
    mongoose.connect(process.env.MONGO_URI, {
        dbname: "MERN_STACK_JOB_SEEKING"
    }).then(() => {
        console.log("Connected to database!");
    }).catch((error) => {
        console.log(`Some error occured while connecting to database: ${error}`);
    })
    
} 