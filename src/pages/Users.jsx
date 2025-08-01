import { useEffect, useState, useRef } from 'react';
import axios from 'axios';
import { FaAngleDoubleLeft, FaAngleDoubleRight, FaEye, FaTrashAlt, FaSearch, FaFilter, FaUserPlus } from "react-icons/fa";
import ReactPaginate from 'react-paginate';
import Modal from 'react-modal';
import { useSelector } from 'react-redux';
import { selectUser } from '../reducers/authSlice';
import { API_Endpoint } from '../utilities/constants';
import { useApiCall } from '../utilities/useApiCall';
import { toast } from 'react-toastify';
import { Slide } from 'react-toastify';
import Toggle from 'react-toggle';
import "react-toggle/style.css";
import Loading from '../components/Loading';
import ConfirmationModal from '../components/ConfirmationModal';
import ModernTable from '../components/ModernTable';

const Users = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [filter, setFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedUser, setSelectedUser] = useState(null);
    const [userDetailsModalOpen, setUserDetailsModalOpen] = useState(false);
    const [userDetailsLoading, setUserDetailsLoading] = useState(false);
    const [confirmationModalOpen, setConfirmationModalOpen] = useState(false);
    const [userToDelete, setUserToDelete] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const user = useSelector(selectUser);
    const makeApiCall = useApiCall();
    const abortController = useRef(null);

    const Per_Page = 10;

    useEffect(() => {
        if (user.token) {
            makeApiCall(fetchUsers, currentPage, filter, searchQuery);
        }
    }, [currentPage, filter, searchQuery, user.token, makeApiCall]);

    const fetchUsers = async (page, filter, searchQuery) => {
        try {
            setLoading(true);
            if (abortController.current) {
                abortController.current.abort();
            }
            abortController.current = new AbortController();

            let url = `${API_Endpoint}admin/users?page=${page}&per_page=${Per_Page}`;
            if (filter !== 'all') {
                url += `&is_active=${filter}`;
            }
            if (searchQuery) {
                url += `&search=${searchQuery}`;
            }

            const response = await axios.get(url, {
                headers: {
                    'Authorization': `Bearer ${user.token}`
                },
                signal: abortController.current.signal,
            });
            setUsers(response.data.data);
            setCurrentPage(response.data.current_page);
            setTotalPages(response.data.last_page);
            setLoading(false);
        } catch (error) {
            if (error.name !== 'AbortError') {
                console.error('Error fetching users:', error);
                setLoading(false);
            }
        }
    };

    const fetchUserDetails = async (userId) => {
        try {
            setUserDetailsLoading(true);
            const response = await axios.get(`${API_Endpoint}admin/users/${userId}`, {
                headers: {
                    'Authorization': `Bearer ${user.token}`
                }
            });
            setSelectedUser(response.data);
            setUserDetailsLoading(false);
        } catch (error) {
            console.error('Error fetching user details:', error);
            setUserDetailsLoading(false);
        }
    };

    const handlePageChange = (data) => {
        setCurrentPage(data.selected + 1);
    };

    const handleFilterChange = (newFilter) => {
        setFilter(newFilter);
        setCurrentPage(1);
    };

    const handleSearchChange = (e) => {
        setSearchQuery(e.target.value);
        setCurrentPage(1);
    };

    const openConfirmationModal = (user) => {
        setUserToDelete(user);
        setConfirmationModalOpen(true);
    };

    const closeConfirmationModal = () => {
        setConfirmationModalOpen(false);
        setUserToDelete(null);
    };

    const handleDeleteUser = async () => {
        if (!userToDelete) return;

        try {
            setIsDeleting(true);
            await axios.delete(`${API_Endpoint}admin/users/${userToDelete.id}`, {
                headers: {
                    'Authorization': `Bearer ${user.token}`
                }
            });
            setIsDeleting(false);
            makeApiCall(fetchUsers, currentPage, filter); // Reload fetching
            closeConfirmationModal();
            toast.success('User deleted successfully', {
                position: "top-right",
                autoClose: 3000,
                hideProgressBar: true,
                closeOnClick: true,
                pauseOnHover: false,
                draggable: false,
                progress: undefined,
                theme: "light",
                transition: Slide,
            });
        } catch (error) {
            console.error('Error deleting user:', error);
            setIsDeleting(false);
            toast.error('Error deleting user', {
                position: "top-right",
                autoClose: 3000,
                hideProgressBar: true,
                closeOnClick: true,
                pauseOnHover: false,
                draggable: false,
                progress: undefined,
                theme: "light",
                transition: Slide,
            });
        }
    };

    const openUserDetailsModal = (user) => {
        fetchUserDetails(user.id);
        setUserDetailsModalOpen(true);
    };

    const closeUserDetailsModal = () => {
        setUserDetailsModalOpen(false);
        setSelectedUser(null);
    };

    const handleToggleActivation = async (userId, currentStatus) => {
        const newStatus = currentStatus == '1' ? 0 : 1;
        const id = toast.info('Updating status...', {
            position: "top-right",
            autoClose: 3000,
            hideProgressBar: true,
            closeOnClick: true,
            pauseOnHover: false,
            draggable: false,
            progress: undefined,
            theme: "light",
            transition: Slide,
        });

        try {
            await axios({
                method: 'put',
                url: `${API_Endpoint}admin/users/${userId}/status?status=${newStatus}`,
                headers: {
                    'Authorization': `Bearer ${user.token}`
                }
            });
            toast.dismiss(id);
            toast.success('User status updated successfully', {
                position: "top-right",
                autoClose: 3000,
                hideProgressBar: true,
                closeOnClick: true,
                pauseOnHover: false,
                draggable: false,
                progress: undefined,
                theme: "light",
                transition: Slide,
            });
            makeApiCall(fetchUsers, currentPage, filter); // Refresh user list
        } catch (error) {
            toast.dismiss(id);
            toast.error('Error updating user status', {
                position: "top-right",
                autoClose: 3000,
                hideProgressBar: true,
                closeOnClick: true,
                pauseOnHover: false,
                draggable: false,
                progress: undefined,
                theme: "light",
                transition: Slide,
            });
        }
    };

    // Table headers configuration
    const tableHeaders = [
        {
            key: 'name',
            label: 'User',
            subtitle: 'Profile & Details',
            icon: <FaUserPlus className="w-5 h-5 text-white" />,
            isName: true,
            render: (value, row) => (
                <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                        <FaUserPlus className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <p className="font-semibold text-gray-900">
                            {row.first_name} {row.last_name}
                        </p>
                        <p className="text-sm text-gray-500">ID: {row.id}</p>
                    </div>
                </div>
            )
        },
        {
            key: 'email',
            label: 'Email',
            subtitle: 'Contact Information',
            isEmail: true
        },
        {
            key: 'role',
            label: 'Role',
            subtitle: 'User Type',
            isStatus: true
        },
        {
            key: 'is_active',
            label: 'Status',
            subtitle: 'Active/Inactive',
            isToggle: true,
            toggleComponent: (row) => (
                <Toggle
                    checked={row.is_active === 1}
                    onChange={() => handleToggleActivation(row.id, row.is_active)}
                    icons={false}
                    className="modern-toggle"
                />
            )
        },
        {
            key: 'created_at',
            label: 'Joined',
            subtitle: 'Registration Date',
            isDate: true
        }
    ];

    // Table actions
    const tableActions = [
        {
            icon: <FaEye className="w-4 h-4" />,
            onClick: openUserDetailsModal,
            className: "text-blue-600 hover:bg-blue-50",
            title: "View Details"
        },
        {
            icon: <FaTrashAlt className="w-4 h-4" />,
            onClick: openConfirmationModal,
            className: "text-red-600 hover:bg-red-50",
            title: "Delete User"
        }
    ];

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50 p-6">
            {/* Header */}
            <div className="mb-8">
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900 mb-2">User Management</h1>
                        <p className="text-gray-600">Manage your platform users and their permissions</p>
                    </div>
                    <button className="btn-primary flex items-center space-x-2">
                        <FaUserPlus className="w-4 h-4" />
                        <span>Add User</span>
                    </button>
                </div>

                {/* Search and Filters */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 mb-6">
                    <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
                        {/* Search */}
                        <div className="relative flex-1 max-w-md">
                            <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                            <input
                                type="text"
                                placeholder="Search users by name or email..."
                                value={searchQuery}
                                onChange={handleSearchChange}
                                className="modern-input pl-10"
                            />
                        </div>

                        {/* Filters */}
                        <div className="flex items-center space-x-2">
                            <FaFilter className="text-gray-500 w-4 h-4" />
                            <button
                                className={`px-4 py-2 rounded-xl font-medium transition-all duration-200 ${
                                    filter === 'all' 
                                        ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg' 
                                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                }`}
                                onClick={() => handleFilterChange('all')}
                            >
                                All Users
                            </button>
                            <button
                                className={`px-4 py-2 rounded-xl font-medium transition-all duration-200 ${
                                    filter === 'active' 
                                        ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg' 
                                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                }`}
                                onClick={() => handleFilterChange('active')}
                            >
                                Active
                            </button>
                            <button
                                className={`px-4 py-2 rounded-xl font-medium transition-all duration-200 ${
                                    filter === 'inactive' 
                                        ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg' 
                                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                }`}
                                onClick={() => handleFilterChange('inactive')}
                            >
                                Inactive
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Users Table */}
            <ModernTable
                headers={tableHeaders}
                data={users}
                loading={loading}
                emptyMessage="No users found. Try adjusting your search or filter criteria."
                emptyIcon={FaUserPlus}
                actions={tableActions}
            />

            {/* Pagination */}
            {!loading && users.length > 0 && (
                <div className="mt-6">
                    <ReactPaginate
                        previousLabel={<FaAngleDoubleLeft />}
                        nextLabel={<FaAngleDoubleRight />}
                        pageCount={totalPages}
                        onPageChange={handlePageChange}
                        containerClassName="pagination"
                        pageClassName=""
                        pageLinkClassName=""
                        previousClassName=""
                        previousLinkClassName=""
                        nextClassName=""
                        nextLinkClassName=""
                        activeClassName="active"
                        disabledClassName="disabled"
                    />
                </div>
            )}

            {/* Modals */}
            <ConfirmationModal
                isOpen={confirmationModalOpen}
                onRequestClose={closeConfirmationModal}
                onConfirm={handleDeleteUser}
                message="Are you sure you want to delete this user? This action cannot be undone."
                isDeleting={isDeleting}
            />

            <Modal
                isOpen={userDetailsModalOpen}
                onRequestClose={closeUserDetailsModal}
                contentLabel="User Details"
                className="modern-modal"
            >
                {userDetailsLoading ? (
                    <div className="flex justify-center items-center py-8">
                        <Loading />
                    </div>
                ) : (
                    selectedUser && (
                        <div>
                            <h2 className="text-2xl font-bold text-gray-900 mb-6">User Details</h2>
                            <div className="space-y-4">
                                <div className="flex items-center space-x-4">
                                    <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                                        <FaUserPlus className="w-8 h-8 text-white" />
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-semibold text-gray-900">
                                            {selectedUser.first_name} {selectedUser.last_name}
                                        </h3>
                                        <p className="text-gray-500">{selectedUser.email}</p>
                                    </div>
                                </div>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="bg-gray-50 rounded-lg p-4">
                                        <p className="text-sm font-medium text-gray-500 mb-1">Role</p>
                                        <p className="text-gray-900 capitalize">{selectedUser.role}</p>
                                    </div>
                                    <div className="bg-gray-50 rounded-lg p-4">
                                        <p className="text-sm font-medium text-gray-500 mb-1">Status</p>
                                        <p className={`font-medium ${selectedUser.is_active === 1 ? 'text-green-600' : 'text-red-600'}`}>
                                            {selectedUser.is_active === 1 ? 'Active' : 'Inactive'}
                                        </p>
                                    </div>
                                    <div className="bg-gray-50 rounded-lg p-4">
                                        <p className="text-sm font-medium text-gray-500 mb-1">Joined Date</p>
                                        <p className="text-gray-900">
                                            {new Date(selectedUser.created_at).toLocaleDateString()}
                                        </p>
                                    </div>
                                    <div className="bg-gray-50 rounded-lg p-4">
                                        <p className="text-sm font-medium text-gray-500 mb-1">User ID</p>
                                        <p className="text-gray-900">{selectedUser.id}</p>
                                    </div>
                                </div>
                            </div>
                            
                            <div className="flex justify-end space-x-3 mt-6">
                                <button
                                    onClick={closeUserDetailsModal}
                                    className="btn-secondary"
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    )
                )}
            </Modal>
        </div>
    );
};

export default Users;