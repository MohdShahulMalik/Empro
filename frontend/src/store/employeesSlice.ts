import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import type { Employee, CreateEmployeeData, UpdateEmployeeData } from "../types";
import { employeeApi } from "../services/api";
import { getApiErrorMessage } from "../utils/errors";

interface EmployeesState {
  data: Employee[];
  loading: boolean;
  error: string | null;
  // True once a fetch has succeeded; page mounts dispatch fetchEmployees on
  // every visit, so skip the network round trip when data is already here.
  // Mutations keep `data` up to date locally, so it stays coherent.
  fetched: boolean;
}

const initialState: EmployeesState = {
  data: [],
  loading: false,
  error: null,
  fetched: false,
};

// Async thunks
export const fetchEmployees = createAsyncThunk(
  "employees/fetchAll",
  async (_arg: { force?: boolean } | undefined, { rejectWithValue }) => {
    try {
      const response = await employeeApi.getAll();
      return response.data;
    } catch (error: unknown) {
      return rejectWithValue(getApiErrorMessage(error, "Failed to fetch employees"));
    }
  },
  {
    condition: (arg, { getState }) =>
      arg?.force === true ||
      !(getState() as { employees: EmployeesState }).employees.fetched,
  }
);

export const createEmployee = createAsyncThunk(
  "employees/create",
  async (employeeData: CreateEmployeeData, { rejectWithValue }) => {
    try {
      const response = await employeeApi.create(employeeData);
      return {
        id: response.data.id,
        employee_id: response.data.employee_id,
        ...employeeData,
      } as Employee;
    } catch (error: unknown) {
      return rejectWithValue(getApiErrorMessage(error, "Failed to create employee"));
    }
  }
);

export const updateEmployeeAsync = createAsyncThunk(
  "employees/update",
  async (
    { id, data }: { id: string; data: UpdateEmployeeData },
    { rejectWithValue }
  ) => {
    try {
      await employeeApi.update(id, data);
      return { id, data };
    } catch (error: unknown) {
      return rejectWithValue(getApiErrorMessage(error, "Failed to update employee"));
    }
  }
);

export const deleteEmployeeAsync = createAsyncThunk(
  "employees/delete",
  async (id: string, { rejectWithValue }) => {
    try {
      await employeeApi.delete(id);
      return id;
    } catch (error: unknown) {
      return rejectWithValue(getApiErrorMessage(error, "Failed to delete employee"));
    }
  }
);

const employeesSlice = createSlice({
  name: "employees",
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch
      .addCase(fetchEmployees.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchEmployees.fulfilled, (state, action) => {
        state.loading = false;
        state.fetched = true;
        state.data = action.payload;
      })
      .addCase(fetchEmployees.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Create
      .addCase(createEmployee.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createEmployee.fulfilled, (state, action) => {
        state.loading = false;
        state.data.push(action.payload);
      })
      .addCase(createEmployee.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Update
      .addCase(updateEmployeeAsync.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateEmployeeAsync.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.data.findIndex(
          (e) => e.id.key.String === action.payload.id
        );
        if (index !== -1) {
          state.data[index] = {
            ...state.data[index],
            ...action.payload.data,
          };
        }
      })
      .addCase(updateEmployeeAsync.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Delete
      .addCase(deleteEmployeeAsync.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteEmployeeAsync.fulfilled, (state, action) => {
        state.loading = false;
        state.data = state.data.filter(
          (e) => e.id.key.String !== action.payload
        );
      })
      .addCase(deleteEmployeeAsync.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearError } = employeesSlice.actions;
export default employeesSlice.reducer;
