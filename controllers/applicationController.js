import { catchAsyncError } from "../middlewares/catchAsyncError.js";
import ErrorHandler from "../middlewares/error.js";
import { Application } from "../models/applicationSchema.js";
import cloudinary from "cloudinary";
import { Job } from "../models/jobSchema.js";


export const postApplication = catchAsyncError(async (req, res, next) => {
    // Implementation for posting a new application
    const { role } = req.user;
    if (role === "Employer") {
        return next(
            new ErrorHandler("Employer is not allowed to access this resources!", 400)
        )
    };
    if (!req.files || Object.keys(req.files).length === 0) {
        return next(new ErrorHandler("Please upload your resume!", 400));
    }

    const { resume } = req.files;


    const allowedFormats = ["image/png", "image/jpg", "image/jpeg", "image/webp"];
    if (!allowedFormats.includes(resume.mimetype)) {
        return next(
            new ErrorHandler("Invalid file type. Please upload your resume in png, jpg or webp format!", 400)
        );
    };

    const cloudinaryResponse = await cloudinary.uploader.upload(resume.tempFilePath);

    if (!cloudinaryResponse || cloudinaryResponse.error) {
        console.error("Cloudinary upload error:", cloudinaryResponse.error || "Unknown cloudinary error");
        return next(new ErrorHandler("Failed to upload resume. Please try again later.", 500));
    }

    const{name, email, coverLetter, phone, address, jobId} = req.body;
    const applicantID = {
        user: req.user._id,
        role: "Job Seeker",
    };
    if(!jobId){
        return next(new ErrorHandler("Job not found!", 404));
    }
    const jobDetails = await Job.findById(jobId);
    if(!jobDetails){
        return next(new ErrorHandler("Job not found!", 404));
    }

    const employerID = {
        user: jobDetails.postedBy,
        role: "Employer",
    };

    if(!name || !email || !coverLetter || !phone || !address || !applicantID || !employerID || !resume ){
        return next(new ErrorHandler("Please fill all the required fields!", 400));
    };

    const application = await Application.create({
        name,
        email,
        coverLetter,    
        phone,
        address,
        applicantID,
        employerID, 
        resume: {
            public_id: cloudinaryResponse.public_id,
            url: cloudinaryResponse.secure_url,
        },
    });

    res.status(200).json({
        success: true,
        message: "Application submitted successfully!",
        application,
    });

});



export const employerGetAllApplications = catchAsyncError(async (req, res, next) => {
    const { role } = req.user;
    if (role === "Job Seeker") {
        return next(
            new ErrorHandler("Job Seeker is not allowed to access this resources!", 400)
        )
    };
    const { _id } = req.user;
    const applications = await Application.find({ 'employerID.user': _id });
    res.status(200).json({
        success: true,
        applications,
    });
});

export const jobSeekerGetAllApplications = catchAsyncError(async (req, res, next) => {
    const { role } = req.user;
    if (role === "Employer") {
        return next(
            new ErrorHandler("Employer is not allowed to access this resources!", 400)
        )
    };
    const { _id } = req.user;
    const applications = await Application.find({ 'applicantID.user': _id });
    res.status(200).json({
        success: true,
        applications,
    });
});

export const jobSeekerDeleteApplication = catchAsyncError(async (req, res, next) => {
    const { role } = req.user;
    if (role === "Employer") {
        return next(
            new ErrorHandler("Employer is not allowed to delete applications!", 400)
        )
    };
    const { id } = req.params;
    const applications = await Application.findById(id);
    if (!applications) {
        return next(new ErrorHandler("Oops, application not found!", 404));
    }
    await applications.deleteOne();
    res.status(200).json({ success: true, message: "Application deleted successfully!" });
});

