import { useRef, useState, useEffect, type ChangeEvent } from "react";
import { useNavigate } from "react-router-dom";
import Modal, {
  type ModalHandle,
  ConfirmModal,
  type ConfirmModalHandle,
} from "../components/Modal";
import Button from "../components/Button";
import { employeeFormConfig } from "../utils/formConfig";
import Header from "../components/Header";
import Table from "../components/Table";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import {
  fetchEmployees,
  createEmployee,
  updateEmployeeAsync,
  deleteEmployeeAsync,
} from "../store/employeesSlice";

export default function Employees() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { data: employeesData, loading, error } = useAppSelector(
    (state) => state.employees
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [roleFilter, setRoleFilter] = useState<string>("");
  const addEmployeeModalRef = useRef<ModalHandle>(null);
  const editEmployeeModalRef = useRef<ModalHandle>(null);
  const deletingEmployeeModalRef = useRef<ConfirmModalHandle>(null);

  useEffect(() => {
    dispatch(fetchEmployees());
  }, [dispatch]);

  const handleAddingEmployees = (formData: Record<string, string>) => {
    const employeeData = {
      name: {
        first_name: formData["0"],
        last_name: formData["1"],
      },
      email: formData["2"],
      role: formData["3"],
    };
    dispatch(createEmployee(employeeData));
  };

  const handleEditingEmployee = (formData: Record<string, string>) => {
    if (editingId === null) return;

    const data = {
      name: {
        first_name: formData["0"],
        last_name: formData["1"],
      },
      email: formData["2"],
      role: formData["3"],
    };
    dispatch(updateEmployeeAsync({ id: editingId, data }));
  };

  const handleOpenAddEmployeeModal = () => {
    addEmployeeModalRef.current?.open();
  };

  const handleOpenEditEmployeeModal = (id: string) => {
    setEditingId(id);
    const employee = employeesData.find((e) => e.id.key.String === id);
    if (!employee) return;

    const initialData = {
      "0": employee.name.first_name,
      "1": employee.name.last_name,
      "2": employee.email,
      "3": employee.role,
    };
    editEmployeeModalRef.current?.open(initialData);
  };

  const handleOpenDeletionModal = (id: string) => {
    setDeletingId(id);
    deletingEmployeeModalRef.current?.open();
  };

  const handleDeletion = () => {
    if (deletingId !== null) {
      dispatch(deleteEmployeeAsync(deletingId));
    }
  };

  const onSearchInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  };

  const onRoleFilterChange = (e: ChangeEvent<HTMLSelectElement>) => {
    setRoleFilter(e.target.value);
  };

  const handleViewPolicies = (employeeId: string) => {
    navigate(`/policies?empId=${employeeId}`);
  };

  const roleOptions = Array.from(
    new Set(
      employeesData
        .map((employee) => employee.role.trim())
        .filter((role) => role !== ""),
    ),
  ).sort((a, b) => a.localeCompare(b));

  const filteredEmployeesData = employeesData.filter((employee) => {
    const searchMatch =
      searchTerm === "" ||
      `${employee.name.first_name} ${employee.name.last_name}`
        .toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      employee.email.toLowerCase().includes(searchTerm.toLowerCase());

    const roleMatch =
      roleFilter === "" || employee.role.trim() === roleFilter;

    return searchMatch && roleMatch;
  });

  if (loading && employeesData.length === 0) {
    return <div className="p-8 text-center text-foreground">Loading employees...</div>;
  }

  if (error) {
    return <div className="p-8 text-center text-red-500">Error: {error}</div>;
  }

  return (
    <section className="w-[min(72rem,94vw)] overflow-hidden rounded-2xl border-2 border-border-default bg-surface-700 text-foreground sm:rounded-4xl sm:border-4 mt-10">
      <article>
        <Header
          subject="Employee"
          onChange={onSearchInputChange}
          button={
            <Button
              size="medium"
              text="Add"
              onClick={handleOpenAddEmployeeModal}
              className="shrink-0"
            />
          }
          dropdownOptions={roleOptions}
          dropdownValue={roleFilter}
          onDropdownChange={onRoleFilterChange}
          dropdownPlaceholder="Filter by Role"
        >
          Employees
        </Header>
      </article>
      <hr className="border-border-muted" />
      <article>
        <Table
          tableName="Employees"
          tableData={filteredEmployeesData}
          onEditClick={handleOpenEditEmployeeModal}
          onDeleteClick={handleOpenDeletionModal}
          onViewPoliciesClick={handleViewPolicies}
        />
      </article>
      <Modal
        heading="Add Employees"
        ref={addEmployeeModalRef}
        config={employeeFormConfig}
        onClick={handleAddingEmployees}
      />
      <Modal
        heading="Edit Employees"
        config={employeeFormConfig}
        ref={editEmployeeModalRef}
        onClick={handleEditingEmployee}
      />
      <ConfirmModal
        ref={deletingEmployeeModalRef}
        onConfirm={handleDeletion}
        heading="Employee"
      />
    </section>
  );
}
