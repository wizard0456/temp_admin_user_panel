import { useEffect, useState, useRef } from 'react';
import axios from 'axios';
import { FaAngleDoubleLeft, FaAngleDoubleRight, FaEye, FaTrashAlt, FaSearch, FaFilter, FaEnvelope, FaEdit } from "react-icons/fa";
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

const Newsletter = () => {
    const [newsletters, setNewsletters] = useState([]);
    const [loading, setLoading] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [filter, setFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedNewsletter, setSelectedNewsletter] = useState(null);
    const [newsletterDetailsModalOpen, setNewsletterDetailsModalOpen] = useState(false);
    const [newsletterDetailsLoading, setNewsletterDetailsLoading] = useState(false);
    const [confirmationModalOpen, setConfirmationModalOpen] = useState(false);
    const [newsletterToDelete, setNewsletterToDelete] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const user = useSelector(selectUser);
    const makeApiCall = useApiCall();
    const abortController = useRef(null);

    const Per_Page = 10;

    useEffect(() => {
        if (user.token) {
            makeApiCall(fetchNewsletters, currentPage, filter, searchQuery);
        }
    }, [currentPage, filter, searchQuery, user.token, makeApiCall]);

    const fetchNewsletters = async (page, filter, searchQuery) => {
        try {
            setLoading(true);
            if (abortController.current) {
                abortController.current.abort();
            }
            abortController.current = new AbortController();

            let url = `${API_Endpoint}admin/newsletter?page=${page}&per_page=${Per_Page}`;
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
            setNewsletters(response.data.data || []);
            setCurrentPage(response.data.current_page || 1);
            setTotalPages(response.data.last_page || 1);
            setLoading(false);
        } catch (error) {
            if (error.name !== 'AbortError') {
                console.error('Error fetching newsletters:', error);
                setLoading(false);
            }
        }
    };

    const fetchNewsletterDetails = async (newsletterId) => {
        try {
            setNewsletterDetailsLoading(true);
            const response = await axios.get(`${API_Endpoint}admin/newsletter/${newsletterId}`, {
                headers: {
                    'Authorization': `Bearer ${user.token}`
                }
            });
            setSelectedNewsletter(response.data);
            setNewsletterDetailsLoading(false);
        } catch (error) {
            console.error('Error fetching newsletter details:', error);
            setNewsletterDetailsLoading(false);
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

    const openConfirmationModal = (newsletter) => {
        setNewsletterToDelete(newsletter);
        setConfirmationModalOpen(true);
    };

    const closeConfirmationModal = () => {
        setConfirmationModalOpen(false);
        setNewsletterToDelete(null);
    };

    const handleDeleteNewsletter = async () => {
        if (!newsletterToDelete) return;

        try {
            setIsDeleting(true);
            await axios.delete(`${API_Endpoint}admin/newsletter/${newsletterToDelete.id}`, {
                headers: {
                    'Authorization': `Bearer ${user.token}`
                }
            });
            setIsDeleting(false);
            makeApiCall(fetchNewsletters, currentPage, filter);
            closeConfirmationModal();
            toast.success('Newsletter deleted successfully', {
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
            console.error('Error deleting newsletter:', error);
            setIsDeleting(false);
            toast.error('Error deleting newsletter', {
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

    const openNewsletterDetailsModal = (newsletter) => {
        fetchNewsletterDetails(newsletter.id);
        setNewsletterDetailsModalOpen(true);
    };

    const closeNewsletterDetailsModal = () => {
        setNewsletterDetailsModalOpen(false);
        setSelectedNewsletter(null);
    };

    // Table headers configuration
    const tableHeaders = [
        {
            key: 'email',
            label: 'Newsletter',
            subtitle: 'Subscriber Details',
            icon: <FaEnvelope className="w-5 h-5 text-white" />,
            render: (value, row) => (
                <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                        <FaEnvelope className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <p className="font-semibold text-gray-900">{row.email}</p>
                        <p className="text-sm text-gray-500">ID: {row.id}</p>
                    </div>
                </div>
            )
        },
        {
            key: 'name',
            label: 'Name',
            subtitle: 'Subscriber Name',
            render: (value, row) => (
                <p className="text-gray-700 font-medium">{row.name || 'Anonymous'}</p>
            )
        },
        {
            key: 'status',
            label: 'Status',
            subtitle: 'Subscription Status',
            render: (value, row) => (
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    row.status === 'active' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-red-100 text-red-800'
                }`}>
                    {row.status === 'active' ? 'Active' : 'Inactive'}
                </span>
            )
        },
        {
            key: 'created_at',
            label: 'Subscribed',
            subtitle: 'Subscription Date',
            isDate: true
        }
    ];

    // Table actions
    const tableActions = [
        {
            icon: <FaEye className="w-4 h-4" />,
            onClick: openNewsletterDetailsModal,
            className: "text-blue-600 hover:bg-blue-50",
            title: "View Details"
        },
        {
            icon: <FaEdit className="w-4 h-4" />,
            onClick: () => {},
            className: "text-green-600 hover:bg-green-50",
            title: "Edit Newsletter"
        },
        {
            icon: <FaTrashAlt className="w-4 h-4" />,
            onClick: openConfirmationModal,
            className: "text-red-600 hover:bg-red-50",
            title: "Delete Newsletter"
        }
    ];

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50 p-6">
            {/* Header */}
            <div className="mb-8">
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900 mb-2">Newsletter Management</h1>
                        <p className="text-gray-600">Manage your newsletter subscribers and campaigns</p>
                    </div>
                    <button className="btn-primary flex items-center space-x-2">
                        <FaEnvelope className="w-4 h-4" />
                        <span>Add Subscriber</span>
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
                                placeholder="Search subscribers by email..."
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
                                All Subscribers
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

            {/* Newsletter Table */}
            <ModernTable
                headers={tableHeaders}
                data={newsletters}
                loading={loading}
                emptyMessage="No newsletter subscribers found. Try adjusting your search or filter criteria."
                emptyIcon={FaEnvelope}
                actions={tableActions}
            />

            {/* Pagination */}
            {!loading && newsletters.length > 0 && (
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
                onConfirm={handleDeleteNewsletter}
                message="Are you sure you want to delete this newsletter subscriber? This action cannot be undone."
                isDeleting={isDeleting}
            />

            <Modal
                isOpen={newsletterDetailsModalOpen}
                onRequestClose={closeNewsletterDetailsModal}
                contentLabel="Newsletter Details"
                className="modern-modal"
            >
                {newsletterDetailsLoading ? (
                    <div className="flex justify-center items-center py-8">
                        <Loading />
                    </div>
                ) : (
                    selectedNewsletter && (
                        <div>
                            <h2 className="text-2xl font-bold text-gray-900 mb-6">Newsletter Details</h2>
                            <div className="space-y-4">
                                <div className="flex items-center space-x-4">
                                    <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                                        <FaEnvelope className="w-8 h-8 text-white" />
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-semibold text-gray-900">{selectedNewsletter.email}</h3>
                                        <p className="text-gray-500">Subscriber ID: {selectedNewsletter.id}</p>
                                    </div>
                                </div>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="bg-gray-50 rounded-lg p-4">
                                        <p className="text-sm font-medium text-gray-500 mb-1">Name</p>
                                        <p className="text-gray-900">{selectedNewsletter.name || 'Anonymous'}</p>
                                    </div>
                                    <div className="bg-gray-50 rounded-lg p-4">
                                        <p className="text-sm font-medium text-gray-500 mb-1">Status</p>
                                        <p className={`font-medium ${selectedNewsletter.status === 'active' ? 'text-green-600' : 'text-red-600'}`}>
                                            {selectedNewsletter.status === 'active' ? 'Active' : 'Inactive'}
                                        </p>
                                    </div>
                                    <div className="bg-gray-50 rounded-lg p-4">
                                        <p className="text-sm font-medium text-gray-500 mb-1">Subscribed Date</p>
                                        <p className="text-gray-900">
                                            {new Date(selectedNewsletter.created_at).toLocaleDateString()}
                                        </p>
                                    </div>
                                    <div className="bg-gray-50 rounded-lg p-4">
                                        <p className="text-sm font-medium text-gray-500 mb-1">Email</p>
                                        <p className="text-gray-900">{selectedNewsletter.email}</p>
                                    </div>
                                </div>
                            </div>
                            
                            <div className="flex justify-end space-x-3 mt-6">
                                <button
                                    onClick={closeNewsletterDetailsModal}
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

export default Newsletter;