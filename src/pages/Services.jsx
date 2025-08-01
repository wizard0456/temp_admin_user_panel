import { useEffect, useState, useRef } from 'react';
import axios from 'axios';
import { FaAngleDoubleLeft, FaAngleDoubleRight, FaEye, FaTrashAlt, FaSearch, FaFilter, FaCog, FaEdit } from "react-icons/fa";
import ReactPaginate from 'react-paginate';
import Modal from 'react-modal';
import { useSelector } from 'react-redux';
import { selectUser } from '../reducers/authSlice';
import { API_Endpoint } from '../utilities/constants';
import { useApiCall } from '../utilities/useApiCall';
import { toast } from 'react-toastify';
import { Slide } from 'react-toastify';
import Loading from '../components/Loading';
import ConfirmationModal from '../components/ConfirmationModal';
import ModernTable from '../components/ModernTable';

const Services = () => {
    const [services, setServices] = useState([]);
    const [loading, setLoading] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [filter, setFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedService, setSelectedService] = useState(null);
    const [serviceDetailsModalOpen, setServiceDetailsModalOpen] = useState(false);
    const [serviceDetailsLoading, setServiceDetailsLoading] = useState(false);
    const [confirmationModalOpen, setConfirmationModalOpen] = useState(false);
    const [serviceToDelete, setServiceToDelete] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const user = useSelector(selectUser);
    const makeApiCall = useApiCall();
    const abortController = useRef(null);

    const Per_Page = 10;

    useEffect(() => {
        if (user.token) {
            makeApiCall(fetchServices, currentPage, filter, searchQuery);
        }
    }, [currentPage, filter, searchQuery, user.token, makeApiCall]);

    const fetchServices = async (page, filter, searchQuery) => {
        try {
            setLoading(true);
            if (abortController.current) {
                abortController.current.abort();
            }
            abortController.current = new AbortController();

            let url = `${API_Endpoint}admin/services?page=${page}&per_page=${Per_Page}`;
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
            setServices(response.data.data);
            setCurrentPage(response.data.current_page);
            setTotalPages(response.data.last_page);
            setLoading(false);
        } catch (error) {
            if (error.name !== 'AbortError') {
                console.error('Error fetching services:', error);
                setLoading(false);
            }
        }
    };

    const fetchServiceDetails = async (serviceId) => {
        try {
            setServiceDetailsLoading(true);
            const response = await axios.get(`${API_Endpoint}admin/services/${serviceId}`, {
                headers: {
                    'Authorization': `Bearer ${user.token}`
                }
            });
            setSelectedService(response.data);
            setServiceDetailsLoading(false);
        } catch (error) {
            console.error('Error fetching service details:', error);
            setServiceDetailsLoading(false);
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

    const openConfirmationModal = (service) => {
        setServiceToDelete(service);
        setConfirmationModalOpen(true);
    };

    const closeConfirmationModal = () => {
        setConfirmationModalOpen(false);
        setServiceToDelete(null);
    };

    const handleDeleteService = async () => {
        if (!serviceToDelete) return;

        try {
            setIsDeleting(true);
            await axios.delete(`${API_Endpoint}admin/services/${serviceToDelete.id}`, {
                headers: {
                    'Authorization': `Bearer ${user.token}`
                }
            });
            setIsDeleting(false);
            makeApiCall(fetchServices, currentPage, filter);
            closeConfirmationModal();
            toast.success('Service deleted successfully', {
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
            console.error('Error deleting service:', error);
            setIsDeleting(false);
            toast.error('Error deleting service', {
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

    const openServiceDetailsModal = (service) => {
        fetchServiceDetails(service.id);
        setServiceDetailsModalOpen(true);
    };

    const closeServiceDetailsModal = () => {
        setServiceDetailsModalOpen(false);
        setSelectedService(null);
    };

    const handleToggleStatus = async (serviceId, currentStatus) => {
        const newStatus = currentStatus === 1 ? 0 : 1;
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
            await axios.post(`${API_Endpoint}admin/services/${serviceId}/status`, {
                status: newStatus
            }, {
                headers: {
                    'Authorization': `Bearer ${user.token}`
                }
            });
            toast.dismiss(id);
            toast.success('Service status updated successfully', {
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
            makeApiCall(fetchServices, currentPage, filter);
        } catch (error) {
            toast.dismiss(id);
            toast.error('Error updating service status', {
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
            label: 'Service',
            subtitle: 'Service Details',
            icon: <FaCog className="w-5 h-5 text-white" />,
            render: (value, row) => (
                <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                        {row.image ? (
                            <img 
                                src={row.image} 
                                alt={row.name}
                                className="w-8 h-8 rounded-lg object-cover"
                            />
                        ) : (
                            <FaCog className="w-6 h-6 text-white" />
                        )}
                    </div>
                    <div>
                        <p className="font-semibold text-gray-900">{row.name}</p>
                        <p className="text-sm text-gray-500">ID: {row.id}</p>
                    </div>
                </div>
            )
        },
        {
            key: 'description',
            label: 'Description',
            subtitle: 'Service Description',
            render: (value, row) => (
                <p className="text-gray-700 max-w-xs truncate">{row.description || 'No description'}</p>
            )
        },
        {
            key: 'price',
            label: 'Price',
            subtitle: 'Service Cost',
            isAmount: true
        },
        {
            key: 'is_active',
            label: 'Status',
            subtitle: 'Active/Inactive',
            isToggle: true,
            toggleComponent: (row) => (
                <button
                    onClick={() => handleToggleStatus(row.id, row.is_active)}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition-colors duration-200 ${
                        row.is_active === 1 
                            ? 'bg-green-100 text-green-800 hover:bg-green-200' 
                            : 'bg-red-100 text-red-800 hover:bg-red-200'
                    }`}
                >
                    {row.is_active === 1 ? 'Active' : 'Inactive'}
                </button>
            )
        },
        {
            key: 'created_at',
            label: 'Created',
            subtitle: 'Creation Date',
            isDate: true
        }
    ];

    // Table actions
    const tableActions = [
        {
            icon: <FaEye className="w-4 h-4" />,
            onClick: openServiceDetailsModal,
            className: "text-blue-600 hover:bg-blue-50",
            title: "View Details"
        },
        {
            icon: <FaEdit className="w-4 h-4" />,
            onClick: () => {},
            className: "text-green-600 hover:bg-green-50",
            title: "Edit Service"
        },
        {
            icon: <FaTrashAlt className="w-4 h-4" />,
            onClick: openConfirmationModal,
            className: "text-red-600 hover:bg-red-50",
            title: "Delete Service"
        }
    ];

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50 p-6">
            {/* Header */}
            <div className="mb-8">
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900 mb-2">Service Management</h1>
                        <p className="text-gray-600">Manage your audio mixing services and pricing</p>
                    </div>
                    <button className="btn-primary flex items-center space-x-2">
                        <FaCog className="w-4 h-4" />
                        <span>Add Service</span>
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
                                placeholder="Search services by name..."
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
                                All Services
                            </button>
                            <button
                                className={`px-4 py-2 rounded-xl font-medium transition-all duration-200 ${
                                    filter === '1' 
                                        ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg' 
                                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                }`}
                                onClick={() => handleFilterChange('1')}
                            >
                                Active
                            </button>
                            <button
                                className={`px-4 py-2 rounded-xl font-medium transition-all duration-200 ${
                                    filter === '0' 
                                        ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg' 
                                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                }`}
                                onClick={() => handleFilterChange('0')}
                            >
                                Inactive
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Services Table */}
            <ModernTable
                headers={tableHeaders}
                data={services}
                loading={loading}
                emptyMessage="No services found. Try adjusting your search or filter criteria."
                emptyIcon={FaCog}
                actions={tableActions}
            />

            {/* Pagination */}
            {!loading && services.length > 0 && (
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
                onConfirm={handleDeleteService}
                message="Are you sure you want to delete this service? This action cannot be undone."
                isDeleting={isDeleting}
            />

            <Modal
                isOpen={serviceDetailsModalOpen}
                onRequestClose={closeServiceDetailsModal}
                contentLabel="Service Details"
                className="modern-modal"
            >
                {serviceDetailsLoading ? (
                    <div className="flex justify-center items-center py-8">
                        <Loading />
                    </div>
                ) : (
                    selectedService && (
                        <div>
                            <h2 className="text-2xl font-bold text-gray-900 mb-6">Service Details</h2>
                            <div className="space-y-4">
                                <div className="flex items-center space-x-4">
                                    <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                                        {selectedService.image ? (
                                            <img 
                                                src={selectedService.image} 
                                                alt={selectedService.name}
                                                className="w-12 h-12 rounded-lg object-cover"
                                            />
                                        ) : (
                                            <FaCog className="w-8 h-8 text-white" />
                                        )}
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-semibold text-gray-900">{selectedService.name}</h3>
                                        <p className="text-gray-500">Service ID: {selectedService.id}</p>
                                    </div>
                                </div>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="bg-gray-50 rounded-lg p-4">
                                        <p className="text-sm font-medium text-gray-500 mb-1">Description</p>
                                        <p className="text-gray-900">{selectedService.description || 'No description available'}</p>
                                    </div>
                                    <div className="bg-gray-50 rounded-lg p-4">
                                        <p className="text-sm font-medium text-gray-500 mb-1">Price</p>
                                        <p className="text-gray-900 font-semibold">${parseFloat(selectedService.price || 0).toFixed(2)}</p>
                                    </div>
                                    <div className="bg-gray-50 rounded-lg p-4">
                                        <p className="text-sm font-medium text-gray-500 mb-1">Status</p>
                                        <p className={`font-medium ${selectedService.is_active === 1 ? 'text-green-600' : 'text-red-600'}`}>
                                            {selectedService.is_active === 1 ? 'Active' : 'Inactive'}
                                        </p>
                                    </div>
                                    <div className="bg-gray-50 rounded-lg p-4">
                                        <p className="text-sm font-medium text-gray-500 mb-1">Created Date</p>
                                        <p className="text-gray-900">
                                            {new Date(selectedService.created_at).toLocaleDateString()}
                                        </p>
                                    </div>
                                </div>
                            </div>
                            
                            <div className="flex justify-end space-x-3 mt-6">
                                <button
                                    onClick={closeServiceDetailsModal}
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

export default Services;