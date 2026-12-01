import * as yup from 'yup';

export const loginSchema = yup.object({
  email: yup
    .string()
    .trim()
    .email('Please enter a valid email address')
    .required('Email is required'),
  password: yup.string().required('Password is required'),
});

export const forgotOtpSchema = yup.object({
  email: yup
    .string()
    .trim()
    .email('Please enter a valid email address')
    .required('Email is required'),
});

export const verifyOtpSchema = yup.object({
  email: yup
    .string()
    .trim()
    .email('Please enter a valid email address')
    .required('Email is required'),
  otp: yup
    .string()
    .trim()
    .length(6, 'OTP must be 6 digits')
    .required('OTP is required'),
});

export const registerSchema = yup.object({
  name: yup
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .required('Full name is required'),
  email: yup
    .string()
    .trim()
    .email('Please enter a valid email address')
    .required('Email is required'),
  password: yup
    .string()
    .min(6, 'Password must be at least 6 characters')
    .required('Password is required'),
  role: yup
    .string()
    .oneOf(['Admin', 'Instructor'], 'Role must be Admin or Instructor')
    .required('Role is required'),
  specialization: yup.string().trim().optional(),
});

export const adminSessionSchema = yup.object({
  name: yup
    .string()
    .trim()
    .min(2, 'Session name must be at least 2 characters')
    .required('Session name is required'),
  description: yup
    .string()
    .trim()
    .min(3, 'Description must be at least 3 characters')
    .required('Description is required'),
  instructor: yup.string().required('Assigned instructor is required'),
  dateTime: yup.string().required('Date and time is required'),
  maxCapacity: yup
    .number()
    .typeError('Maximum capacity must be a number')
    .integer('Maximum capacity must be a whole number')
    .min(1, 'Maximum capacity must be at least 1')
    .required('Maximum capacity is required'),
  status: yup
    .string()
    .oneOf(['Scheduled', 'In Progress', 'Completed', 'Cancelled'])
    .required('Status is required'),
});

export const instructorSessionSchema = yup.object({
  description: yup
    .string()
    .trim()
    .min(3, 'Description must be at least 3 characters')
    .required('Description is required'),
  status: yup
    .string()
    .oneOf(['Scheduled', 'In Progress', 'Completed', 'Cancelled'])
    .required('Status is required'),
});

export const traineeSchema = yup.object({
  name: yup
    .string()
    .trim()
    .min(2, 'Trainee name must be at least 2 characters')
    .required('Trainee name is required'),
  email: yup
    .string()
    .trim()
    .email('Please enter a valid email address')
    .required('Trainee email is required'),
  phone: yup.string().trim().optional(),
  sessionId: yup.string().optional(),
});

export const createInstructorSchema = yup.object({
  name: yup
    .string()
    .trim()
    .min(2, 'Instructor name must be at least 2 characters')
    .required('Instructor name is required'),
  email: yup
    .string()
    .trim()
    .email('Please enter a valid email address')
    .required('Instructor email is required'),
  password: yup
    .string()
    .min(6, 'Password must be at least 6 characters')
    .required('Password is required'),
  specialization: yup.string().trim().optional(),
});

export const updateInstructorSchema = yup.object({
  name: yup
    .string()
    .trim()
    .min(2, 'Instructor name must be at least 2 characters')
    .required('Instructor name is required'),
  email: yup
    .string()
    .trim()
    .email('Please enter a valid email address')
    .required('Instructor email is required'),
  specialization: yup.string().trim().optional(),
  status: yup.string().oneOf(['Active', 'Inactive']).optional(),
});

export const updateProfileSchema = yup.object({
  name: yup
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .required('Name is required'),
  email: yup
    .string()
    .trim()
    .email('Please enter a valid email address')
    .required('Email is required'),
  specialization: yup.string().trim().optional(),
});

export const enrolSchema = yup.object({
  traineeId: yup.string().required('Please select a trainee to enrol'),
});

export async function validateWithYup(schema, data) {
  try {
    const values = await schema.validate(data, { abortEarly: false });
    return { valid: true, values, errors: {} };
  } catch (err) {
    const errors = {};
    if (err.inner) {
      for (const item of err.inner) {
        if (item.path && !errors[item.path]) {
          errors[item.path] = item.message;
        }
      }
    }
    return {
      valid: false,
      values: null,
      errors,
      message: err.errors?.[0] || 'Validation failed',
    };
  }
}
