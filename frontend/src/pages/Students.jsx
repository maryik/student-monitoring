import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import api from '../services/api';
import { 
  Search, 
  Plus, 
  Filter, 
  Download, 
  Edit, 
  Trash2,
  UserPlus,
  MoreVertical,
  Loader
} from 'lucide-react';

function Students() {
  const [students, setStudents] = useState([]);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [editingStudent, setEditingStudent] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);

  // Загрузка студентов
  const loadStudents = async () => {
    setLoading(true);
    try {
      const response = await api.get('/api/students');
      setStudents(response.data.students);
    } catch (error) {
      console.error('Ошибка загрузки студентов:', error);
    } finally {
      setLoading(false);
    }
  };

  // Загрузка групп
  const loadGroups = async () => {
    try {
      const response = await api.get('/api/students/groups');
      setGroups(response.data.groups);
    } catch (error) {
      console.error('Ошибка загрузки групп:', error);
    }
  };

  useEffect(() => {
    loadStudents();
    loadGroups();
  }, []);

  // Фильтрация студентов
  const filteredStudents = students.filter(student => {
    const matchesSearch = student.fullName?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesGroup = selectedGroup === 'all' || student.group === selectedGroup;
    const isActive = student.isActive !== false;
    return matchesSearch && matchesGroup && isActive;
  });

  // Обновление студента
  const handleUpdateStudent = async () => {
    try {
      const response = await api.put(`/api/students/${editingStudent._id}`, {
        fullName: editingStudent.fullName,
        group: editingStudent.group
      });
      
      setStudents(students.map(s => 
        s._id === editingStudent._id ? response.data.student : s
      ));
      
      setShowEditModal(false);
      setEditingStudent(null);
    } catch (error) {
      console.error('Ошибка обновления:', error);
    }
  };

  // Удаление студента
  const handleDeleteStudent = async (id) => {
    try {
      await api.delete(`/api/students/${id}`);
      setStudents(students.filter(s => s._id !== id));
      setShowDeleteConfirm(null);
    } catch (error) {
      console.error('Ошибка удаления:', error);
    }
  };

  // Форматирование даты
  const formatDate = (date) => {
    if (!date) return '—';
    return new Date(date).toLocaleDateString('ru-RU');
  };

  // Получить инициалы
  const getInitials = (name) => {
    if (!name) return '?';
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return `${parts[0].charAt(0)}${parts[1].charAt(0)}`;
    }
    return name.charAt(0);
  };

  // Экспорт в CSV
  const exportToCSV = () => {
    const headers = ['ФИО', 'Email', 'Группа', 'Дата регистрации'];
    const rows = filteredStudents.map(s => [
      s.fullName,
      s.email,
      s.group || '—',
      formatDate(s.createdAt)
    ]);
    
    const csvContent = [headers, ...rows]
      .map(row => row.join(','))
      .join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'students.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Студенты</h1>
            <p className="text-gray-500 mt-1">
              Управление списком студентов • Всего: {filteredStudents.length}
            </p>
          </div>
          <button className="btn-primary flex items-center gap-2">
            <UserPlus className="w-5 h-5" />
            Добавить студента
          </button>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl shadow-sm p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Поиск по ФИО..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input-field pl-10"
              />
            </div>
            <div className="flex gap-2">
              <select
                value={selectedGroup}
                onChange={(e) => setSelectedGroup(e.target.value)}
                className="input-field w-32"
              >
                <option value="all">Все группы</option>
                {groups.map(group => (
                  <option key={group} value={group}>{group}</option>
                ))}
              </select>
              <button className="btn-secondary flex items-center gap-2">
                <Filter className="w-4 h-4" />
                Фильтр
              </button>
              <button 
                onClick={exportToCSV}
                className="btn-secondary flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Экспорт
              </button>
            </div>
          </div>
        </div>

        {/* Students Table */}
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader className="w-8 h-8 animate-spin text-primary-600" />
              <span className="ml-2 text-gray-600">Загрузка студентов...</span>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="text-center py-20">
              <UserPlus className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">Нет студентов</p>
              <p className="text-sm text-gray-400 mt-1">Добавьте первого студента</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">ФИО</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Email</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Группа</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Дата регистрации</th>
                    <th className="px-6 py-4 text-right text-sm font-semibold text-gray-900">Действия</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredStudents.map((student) => (
                    <tr key={student._id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-gradient-to-r from-primary-500 to-primary-600 rounded-full flex items-center justify-center text-white font-semibold">
                            {getInitials(student.fullName)}
                          </div>
                          <span className="font-medium text-gray-900">{student.fullName}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-gray-600">{student.email}</td>
                      <td className="px-6 py-4">
                        <span className="px-3 py-1 bg-gray-100 rounded-full text-sm text-gray-700">
                          {student.group || 'Не указана'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-500 text-sm">
                        {formatDate(student.createdAt)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => {
                              setEditingStudent(student);
                              setShowEditModal(true);
                            }}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Редактировать"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setShowDeleteConfirm(student._id)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Удалить"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                          <button className="p-2 text-gray-400 hover:bg-gray-100 rounded-lg transition-colors">
                            <MoreVertical className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Модалка редактирования */}
      {showEditModal && editingStudent && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold mb-4">Редактирование студента</h3>
            
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700">ФИО</label>
                <input
                  type="text"
                  value={editingStudent.fullName || ''}
                  onChange={(e) => setEditingStudent({ ...editingStudent, fullName: e.target.value })}
                  className="input-field mt-1"
                />
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-700">Email</label>
                <input
                  type="email"
                  value={editingStudent.email || ''}
                  disabled
                  className="input-field mt-1 bg-gray-50"
                />
                <p className="text-xs text-gray-500 mt-1">Email нельзя изменить</p>
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-700">Группа</label>
                <input
                  type="text"
                  value={editingStudent.group || ''}
                  onChange={(e) => setEditingStudent({ ...editingStudent, group: e.target.value })}
                  className="input-field mt-1"
                  placeholder="ИС-101"
                />
              </div>
            </div>
            
            <div className="flex gap-3 mt-6">
              <button
                onClick={handleUpdateStudent}
                className="btn-primary flex-1"
              >
                Сохранить
              </button>
              <button
                onClick={() => {
                  setShowEditModal(false);
                  setEditingStudent(null);
                }}
                className="btn-secondary flex-1"
              >
                Отмена
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Модалка подтверждения удаления */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold mb-2">Удаление студента</h3>
            <p className="text-gray-600 mb-6">
              Вы уверены, что хотите удалить этого студента? Это действие нельзя отменить.
            </p>
            
            <div className="flex gap-3">
              <button
                onClick={() => handleDeleteStudent(showDeleteConfirm)}
                className="flex-1 bg-red-600 text-white py-2 rounded-lg hover:bg-red-700 transition-colors"
              >
                Удалить
              </button>
              <button
                onClick={() => setShowDeleteConfirm(null)}
                className="flex-1 btn-secondary"
              >
                Отмена
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}

export default Students;